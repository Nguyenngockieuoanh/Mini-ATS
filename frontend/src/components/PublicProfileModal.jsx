import { useEffect, useState } from 'react';
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Button,
  Divider,
  FormControl,
  FormLabel,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  Stack,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Text,
  useToast
} from '@chakra-ui/react';
import apiClient from '../api/client';
import { saveAuthSession } from '../utils/auth';

export default function PublicProfileModal({ isOpen, onClose, user }) {
  const toast = useToast();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFullName(user?.fullName || '');
      setPhone(user?.phone || '');
      setProfileError('');
      setPasswordError('');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
  }, [isOpen, user]);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setProfileError('');
    setSavingProfile(true);
    try {
      const { data } = await apiClient.patch('/auth/profile', {
        fullName: fullName.trim(),
        phone: phone.trim()
      });
      saveAuthSession(data.token, data.user);
      toast({
        title: 'Đã cập nhật thông tin tài khoản',
        status: 'success',
        duration: 2500,
        isClosable: true
      });
      onClose();
    } catch (err) {
      setProfileError(err.response?.data?.message || 'Cập nhật thất bại');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setPasswordError('');
    if (newPassword.length < 6) {
      setPasswordError('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Mật khẩu xác nhận không khớp');
      return;
    }

    setSavingPassword(true);
    try {
      await apiClient.patch('/auth/password', { currentPassword, newPassword });
      toast({
        title: 'Đổi mật khẩu thành công',
        status: 'success',
        duration: 2500,
        isClosable: true
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onClose();
    } catch (err) {
      setPasswordError(err.response?.data?.message || 'Không thể đổi mật khẩu');
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered size="md">
      <ModalOverlay backdropFilter="blur(4px)" />
      <ModalContent borderRadius="2xl" overflow="hidden">
        <ModalHeader pb={2}>Tài khoản của tôi</ModalHeader>
        <ModalCloseButton />
        <ModalBody pb={6}>
          <Tabs colorScheme="blue" variant="soft-rounded" size="sm">
            <TabList mb={4} bg="gray.100" p={1} borderRadius="lg">
              <Tab flex={1} borderRadius="md">
                Thông tin cá nhân
              </Tab>
              <Tab flex={1} borderRadius="md">
                Đổi mật khẩu
              </Tab>
            </TabList>
            <TabPanels>
              <TabPanel px={0} pb={0}>
                {profileError && (
                  <Alert status="error" borderRadius="lg" mb={3} fontSize="sm">
                    <AlertIcon />
                    <AlertDescription>{profileError}</AlertDescription>
                  </Alert>
                )}
                <form onSubmit={handleSaveProfile}>
                  <Stack spacing={3.5}>
                    <FormControl>
                      <FormLabel fontSize="sm" color="gray.600">
                        Email đăng nhập
                      </FormLabel>
                      <Input value={user?.email || ''} isReadOnly bg="gray.50" color="gray.500" />
                    </FormControl>
                    <FormControl isRequired>
                      <FormLabel fontSize="sm">Họ và tên</FormLabel>
                      <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
                    </FormControl>
                    <FormControl>
                      <FormLabel fontSize="sm">Số điện thoại</FormLabel>
                      <Input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0901234567"
                      />
                    </FormControl>
                    <Divider />
                    <Button type="submit" colorScheme="blue" isLoading={savingProfile} w="full">
                      Lưu thay đổi
                    </Button>
                  </Stack>
                </form>
              </TabPanel>
              <TabPanel px={0} pb={0}>
                {passwordError && (
                  <Alert status="error" borderRadius="lg" mb={3} fontSize="sm">
                    <AlertIcon />
                    <AlertDescription>{passwordError}</AlertDescription>
                  </Alert>
                )}
                <form onSubmit={handleChangePassword}>
                  <Stack spacing={3.5}>
                    <FormControl isRequired>
                      <FormLabel fontSize="sm">Mật khẩu hiện tại</FormLabel>
                      <Input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                      />
                    </FormControl>
                    <FormControl isRequired>
                      <FormLabel fontSize="sm">Mật khẩu mới</FormLabel>
                      <Input
                        type="password"
                        placeholder="Tối thiểu 6 ký tự"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                    </FormControl>
                    <FormControl isRequired>
                      <FormLabel fontSize="sm">Xác nhận mật khẩu mới</FormLabel>
                      <Input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                    </FormControl>
                    <Text fontSize="xs" color="gray.500">
                      Nên sử dụng mật khẩu mạnh kết hợp chữ, số và ký tự đặc biệt.
                    </Text>
                    <Button type="submit" colorScheme="blue" isLoading={savingPassword} w="full">
                      Cập nhật mật khẩu
                    </Button>
                  </Stack>
                </form>
              </TabPanel>
            </TabPanels>
          </Tabs>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
