import { useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  Heading,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  InputRightElement,
  Link,
  Stack,
  Text
} from '@chakra-ui/react';
import { Eye, EyeOff, Lock, Mail, Phone, User, UserPlus } from 'lucide-react';
import apiClient from '../../api/client';
import { saveAuthSession } from '../../utils/auth';

export default function CandidateRegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');

    if (password.length < 6) {
      setErrorMsg('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Mật khẩu xác nhận không khớp');
      return;
    }

    setLoading(true);
    try {
      const { data } = await apiClient.post('/auth/register', {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password
      });
      saveAuthSession(data.token, data.user);
      navigate(redirectTo.startsWith('/') ? redirectTo : '/my-applications');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Đăng ký thất bại');
    } finally {
      setLoading(false);
    }
  }

  const loginHref = redirectTo
    ? `/login?redirect=${encodeURIComponent(redirectTo)}`
    : '/login';

  return (
    <Box maxW="md" mx="auto" py={{ base: 4, md: 6 }}>
      <Box
        bg="white"
        p={{ base: 6, md: 8 }}
        borderRadius="2xl"
        border="1px solid"
        borderColor="gray.200"
        shadow="lg"
      >
        <Stack spacing={1} mb={6} textAlign="center">
          <Flex
            w="48px"
            h="48px"
            mx="auto"
            mb={2}
            borderRadius="xl"
            bg="blue.50"
            color="blue.600"
            align="center"
            justify="center"
          >
            <UserPlus size={22} />
          </Flex>
          <Heading size="lg" color="gray.900">
            Tạo tài khoản ứng viên
          </Heading>
          <Text fontSize="sm" color="gray.500">
            Quản lý tập trung mọi hồ sơ ứng tuyển &amp; lịch phỏng vấn tại một nơi
          </Text>
        </Stack>

        {errorMsg && (
          <Alert status="error" borderRadius="xl" mb={4} fontSize="sm">
            <AlertIcon />
            <AlertDescription>{errorMsg}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <Stack spacing={3.5}>
            <FormControl isRequired>
              <FormLabel fontSize="sm" mb={1}>
                Họ và tên
              </FormLabel>
              <InputGroup>
                <InputLeftElement pointerEvents="none" color="gray.400">
                  <User size={16} />
                </InputLeftElement>
                <Input
                  placeholder="Nguyễn Văn An"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </InputGroup>
            </FormControl>

            <FormControl isRequired>
              <FormLabel fontSize="sm" mb={1}>
                Email
              </FormLabel>
              <InputGroup>
                <InputLeftElement pointerEvents="none" color="gray.400">
                  <Mail size={16} />
                </InputLeftElement>
                <Input
                  type="email"
                  placeholder="an.nguyen@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </InputGroup>
            </FormControl>

            <FormControl>
              <FormLabel fontSize="sm" mb={1}>
                Số điện thoại
              </FormLabel>
              <InputGroup>
                <InputLeftElement pointerEvents="none" color="gray.400">
                  <Phone size={16} />
                </InputLeftElement>
                <Input
                  placeholder="0901234567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </InputGroup>
            </FormControl>

            <FormControl isRequired>
              <FormLabel fontSize="sm" mb={1}>
                Mật khẩu
              </FormLabel>
              <InputGroup>
                <InputLeftElement pointerEvents="none" color="gray.400">
                  <Lock size={16} />
                </InputLeftElement>
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Tối thiểu 6 ký tự"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <InputRightElement>
                  <IconButton
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    icon={showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    size="xs"
                    variant="ghost"
                    onClick={() => setShowPassword((prev) => !prev)}
                  />
                </InputRightElement>
              </InputGroup>
            </FormControl>

            <FormControl isRequired>
              <FormLabel fontSize="sm" mb={1}>
                Xác nhận mật khẩu
              </FormLabel>
              <InputGroup>
                <InputLeftElement pointerEvents="none" color="gray.400">
                  <Lock size={16} />
                </InputLeftElement>
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Nhập lại mật khẩu"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </InputGroup>
            </FormControl>

            <Button
              type="submit"
              size="lg"
              colorScheme="blue"
              bg="blue.600"
              _hover={{ bg: 'blue.700' }}
              width="full"
              isLoading={loading}
              mt={1}
            >
              Tạo tài khoản
            </Button>
          </Stack>
        </form>

        <Text fontSize="sm" textAlign="center" mt={6} color="gray.600">
          Đã có tài khoản?{' '}
          <Link as={RouterLink} to={loginHref} color="blue.600" fontWeight="700">
            Đăng nhập
          </Link>
        </Text>
      </Box>
    </Box>
  );
}
