import { useEffect, useState } from 'react';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Avatar,
  Box,
  Button,
  Container,
  Divider,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  Heading,
  HStack,
  IconButton,
  Link,
  Menu,
  MenuButton,
  MenuDivider,
  MenuItem,
  MenuList,
  SimpleGrid,
  Stack,
  Text,
  useDisclosure
} from '@chakra-ui/react';
import {
  Briefcase,
  ChevronDown,
  FileSearch,
  FolderKanban,
  LogOut,
  Mail,
  MapPin,
  Menu as MenuIcon,
  Phone,
  ShieldCheck,
  User as UserIcon
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import PublicProfileModal from '../components/PublicProfileModal';
import {
  AUTH_CHANGED_EVENT,
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  isHrUser
} from '../utils/auth';

export default function PublicLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const mobileDrawer = useDisclosure();
  const profileModal = useDisclosure();

  const [session, setSession] = useState({
    token: getStoredToken(),
    user: getStoredUser()
  });

  useEffect(() => {
    const syncAuth = () => {
      setSession({ token: getStoredToken(), user: getStoredUser() });
    };
    window.addEventListener(AUTH_CHANGED_EVENT, syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const isLoggedIn = Boolean(session.token && session.user);
  const isHr = isLoggedIn && isHrUser(session.user);

  const isTrack = location.pathname.startsWith('/track');
  const isMine = location.pathname.startsWith('/my-applications');
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  const isJobs = !isTrack && !isMine && !isAuthPage;

  function handleLogout() {
    clearAuthSession();
    mobileDrawer.onClose();
    navigate('/');
  }

  return (
    <Flex className="public-shell" direction="column" minH="100vh" bg="#f8fafc">
      {/* Sticky frosted-glass header */}
      <Box
        as="header"
        position="sticky"
        top={0}
        zIndex={100}
        bg="rgba(255, 255, 255, 0.88)"
        backdropFilter="blur(14px)"
        borderBottom="1px solid"
        borderColor="gray.200"
      >
        <Container maxW="7xl" py={3}>
          <Flex align="center" justify="space-between" gap={4}>
            <HStack spacing={8}>
              <RouterLink to="/" style={{ textDecoration: 'none' }}>
                <BrandLogo subtitle="Careers Portal" />
              </RouterLink>

              <HStack spacing={1.5} display={{ base: 'none', md: 'flex' }}>
                <Button
                  as={RouterLink}
                  to="/"
                  leftIcon={<Briefcase size={15} strokeWidth={1.65} />}
                  variant="ghost"
                  size="sm"
                  fontWeight="500"
                  color={isJobs ? 'blue.700' : 'gray.600'}
                  bg={isJobs ? 'blue.50' : 'transparent'}
                  _hover={{
                    bg: isJobs ? 'blue.50' : 'gray.100',
                    color: isJobs ? 'blue.700' : 'gray.900',
                    textDecoration: 'none'
                  }}
                >
                  Việc làm
                </Button>
                <Button
                  as={RouterLink}
                  to="/track"
                  leftIcon={<FileSearch size={15} strokeWidth={1.65} />}
                  variant="ghost"
                  size="sm"
                  fontWeight="500"
                  color={isTrack ? 'blue.700' : 'gray.600'}
                  bg={isTrack ? 'blue.50' : 'transparent'}
                  _hover={{
                    bg: isTrack ? 'blue.50' : 'gray.100',
                    color: isTrack ? 'blue.700' : 'gray.900',
                    textDecoration: 'none'
                  }}
                >
                  Tra cứu hồ sơ
                </Button>
                {isLoggedIn && !isHr && (
                  <Button
                    as={RouterLink}
                    to="/my-applications"
                    leftIcon={<FolderKanban size={15} strokeWidth={1.65} />}
                    variant="ghost"
                    size="sm"
                    fontWeight="500"
                    color={isMine ? 'blue.700' : 'gray.600'}
                    bg={isMine ? 'blue.50' : 'transparent'}
                    _hover={{
                      bg: isMine ? 'blue.50' : 'gray.100',
                      color: isMine ? 'blue.700' : 'gray.900',
                      textDecoration: 'none'
                    }}
                  >
                    Hồ sơ của tôi
                  </Button>
                )}
              </HStack>
            </HStack>

            <HStack spacing={2.5} display={{ base: 'none', md: 'flex' }}>
              {isLoggedIn ? (
                <>
                  {isHr && (
                    <Button
                      as={RouterLink}
                      to="/admin/dashboard"
                      leftIcon={<ShieldCheck size={15} strokeWidth={1.65} />}
                      size="sm"
                      colorScheme="blue"
                      fontWeight="500"
                      _hover={{ textDecoration: 'none', bg: 'blue.700' }}
                    >
                      Cổng quản trị HR
                    </Button>
                  )}
                  <Menu placement="bottom-end">
                    <MenuButton
                      as={Button}
                      variant="outline"
                      size="sm"
                      borderWidth="1px"
                      borderColor="gray.200"
                      bg="white"
                      _hover={{ bg: 'gray.50', borderColor: 'gray.300' }}
                      rightIcon={<ChevronDown size={14} strokeWidth={1.7} />}
                      px={2.5}
                    >
                      <HStack spacing={2}>
                        <Avatar
                          size="xs"
                          name={session.user?.fullName}
                          bg="blue.600"
                          color="white"
                        />
                        <Text fontSize="sm" fontWeight="500" color="gray.800" maxW="140px" isTruncated>
                          {session.user?.fullName}
                        </Text>
                      </HStack>
                    </MenuButton>
                    <MenuList borderRadius="xl" shadow="lg" borderColor="gray.200" py={1.5}>
                      <Box px={3.5} py={2}>
                        <Text fontSize="sm" fontWeight="700" color="gray.800" isTruncated>
                          {session.user?.fullName}
                        </Text>
                        <Text fontSize="xs" color="gray.500" isTruncated>
                          {session.user?.email}
                        </Text>
                      </Box>
                      <MenuDivider my={1} />
                      {!isHr && (
                        <MenuItem
                          as={RouterLink}
                          to="/my-applications"
                          icon={<FolderKanban size={15} />}
                          fontSize="sm"
                        >
                          Hồ sơ ứng tuyển của tôi
                        </MenuItem>
                      )}
                      <MenuItem
                        icon={<UserIcon size={15} />}
                        fontSize="sm"
                        onClick={profileModal.onOpen}
                      >
                        Thông tin &amp; Đổi mật khẩu
                      </MenuItem>
                      <MenuDivider my={1} />
                      <MenuItem
                        icon={<LogOut size={15} />}
                        fontSize="sm"
                        color="red.600"
                        onClick={handleLogout}
                      >
                        Đăng xuất
                      </MenuItem>
                    </MenuList>
                  </Menu>
                </>
              ) : (
                <>
                  <Button as={RouterLink} to="/login" variant="ghost" size="sm" color="gray.700">
                    Đăng nhập
                  </Button>
                  <Button
                    as={RouterLink}
                    to="/register"
                    variant="outline"
                    colorScheme="blue"
                    size="sm"
                  >
                    Đăng ký
                  </Button>
                  <Divider orientation="vertical" h="20px" />
                  <Button
                    as={RouterLink}
                    to="/admin/login"
                    leftIcon={<ShieldCheck size={15} strokeWidth={1.65} />}
                    colorScheme="blue"
                    size="sm"
                    bg="blue.600"
                    _hover={{ bg: 'blue.700', textDecoration: 'none' }}
                  >
                    Cổng HR
                  </Button>
                </>
              )}
            </HStack>

            <IconButton
              aria-label="Mở menu"
              icon={<MenuIcon size={20} />}
              variant="ghost"
              display={{ base: 'flex', md: 'none' }}
              onClick={mobileDrawer.onOpen}
            />
          </Flex>
        </Container>
      </Box>

      {/* Main Content */}
      <Box as="main" flex={1}>
        <Container maxW="7xl" py={{ base: 6, md: 8 }}>
          <Outlet />
        </Container>
      </Box>

      {/* Professional Footer */}
      <Box as="footer" bg="#0f172a" color="gray.300" mt={16}>
        <Container maxW="7xl" py={12}>
          <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={8}>
            <Stack spacing={3}>
              <BrandLogo dark subtitle="Careers Portal" />
              <Text fontSize="sm" color="gray.400" lineHeight="tall">
                Nền tảng quản lý quy trình tuyển dụng tinh gọn dành cho doanh nghiệp vừa và nhỏ — minh
                bạch tiến trình cho ứng viên, tối ưu vận hành cho đội ngũ HR.
              </Text>
            </Stack>

            <Stack spacing={2.5}>
              <Heading size="xs" color="white" textTransform="uppercase" letterSpacing="wider" mb={1}>
                Ứng viên
              </Heading>
              <Link as={RouterLink} to="/" fontSize="sm" color="gray.400" _hover={{ color: 'white' }}>
                Việc làm đang mở
              </Link>
              <Link as={RouterLink} to="/track" fontSize="sm" color="gray.400" _hover={{ color: 'white' }}>
                Tra cứu trạng thái hồ sơ
              </Link>
              <Link
                as={RouterLink}
                to="/my-applications"
                fontSize="sm"
                color="gray.400"
                _hover={{ color: 'white' }}
              >
                Quản lý hồ sơ đã nộp
              </Link>
            </Stack>

            <Stack spacing={2.5}>
              <Heading size="xs" color="white" textTransform="uppercase" letterSpacing="wider" mb={1}>
                Doanh nghiệp
              </Heading>
              <Link
                as={RouterLink}
                to="/admin/login"
                fontSize="sm"
                color="gray.400"
                _hover={{ color: 'white' }}
              >
                Cổng quản trị HR
              </Link>
              <Link
                as={RouterLink}
                to="/register"
                fontSize="sm"
                color="gray.400"
                _hover={{ color: 'white' }}
              >
                Đăng ký tài khoản ứng viên
              </Link>
            </Stack>

            <Stack spacing={2.5}>
              <Heading size="xs" color="white" textTransform="uppercase" letterSpacing="wider" mb={1}>
                Liên hệ tuyển dụng
              </Heading>
              <HStack spacing={2} fontSize="sm" color="gray.400">
                <Mail size={14} />
                <Text>hr@company.com</Text>
              </HStack>
              <HStack spacing={2} fontSize="sm" color="gray.400">
                <Phone size={14} />
                <Text>(028) 3999 8888</Text>
              </HStack>
              <HStack spacing={2} fontSize="sm" color="gray.400" align="flex-start">
                <Box mt={0.5}>
                  <MapPin size={14} />
                </Box>
                <Text>Quận 1, TP. Hồ Chí Minh</Text>
              </HStack>
            </Stack>
          </SimpleGrid>

          <Divider borderColor="whiteAlpha.200" my={8} />

          <Flex justify="space-between" align="center" wrap="wrap" gap={3} fontSize="xs" color="gray.500">
            <Text>© {new Date().getFullYear()} Mini ATS. Bảo lưu mọi quyền.</Text>
            <HStack spacing={5}>
              <Text>Bảo mật thông tin ứng viên</Text>
              <Text>Hỗ trợ: hr@company.com</Text>
            </HStack>
          </Flex>
        </Container>
      </Box>

      {/* Mobile Navigation Drawer */}
      <Drawer isOpen={mobileDrawer.isOpen} placement="right" onClose={mobileDrawer.onClose}>
        <DrawerOverlay />
        <DrawerContent>
          <DrawerCloseButton />
          <DrawerHeader borderBottomWidth="1px">
            <BrandLogo compact subtitle="Careers" />
          </DrawerHeader>
          <DrawerBody py={5}>
            <Stack spacing={2}>
              <Button
                as={RouterLink}
                to="/"
                variant={isJobs ? 'solid' : 'ghost'}
                colorScheme={isJobs ? 'blue' : 'gray'}
                justifyContent="flex-start"
                leftIcon={<Briefcase size={16} />}
                onClick={mobileDrawer.onClose}
              >
                Việc làm đang mở
              </Button>
              <Button
                as={RouterLink}
                to="/track"
                variant={isTrack ? 'solid' : 'ghost'}
                colorScheme={isTrack ? 'blue' : 'gray'}
                justifyContent="flex-start"
                leftIcon={<FileSearch size={16} />}
                onClick={mobileDrawer.onClose}
              >
                Tra cứu hồ sơ
              </Button>
              {isLoggedIn && !isHr && (
                <Button
                  as={RouterLink}
                  to="/my-applications"
                  variant={isMine ? 'solid' : 'ghost'}
                  colorScheme={isMine ? 'blue' : 'gray'}
                  justifyContent="flex-start"
                  leftIcon={<FolderKanban size={16} />}
                  onClick={mobileDrawer.onClose}
                >
                  Hồ sơ của tôi
                </Button>
              )}

              <Divider my={3} />

              {isLoggedIn ? (
                <>
                  <Box px={2} py={1}>
                    <Text fontWeight="700" fontSize="sm">
                      {session.user?.fullName}
                    </Text>
                    <Text fontSize="xs" color="gray.500">
                      {session.user?.email}
                    </Text>
                  </Box>
                  {isHr && (
                    <Button
                      as={RouterLink}
                      to="/admin/dashboard"
                      colorScheme="blue"
                      leftIcon={<ShieldCheck size={16} />}
                      onClick={mobileDrawer.onClose}
                    >
                      Vào Cổng HR
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    leftIcon={<UserIcon size={16} />}
                    onClick={() => {
                      mobileDrawer.onClose();
                      profileModal.onOpen();
                    }}
                  >
                    Tài khoản &amp; Đổi mật khẩu
                  </Button>
                  <Button
                    variant="ghost"
                    colorScheme="red"
                    leftIcon={<LogOut size={16} />}
                    onClick={handleLogout}
                  >
                    Đăng xuất
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    as={RouterLink}
                    to="/login"
                    variant="outline"
                    colorScheme="blue"
                    onClick={mobileDrawer.onClose}
                  >
                    Đăng nhập ứng viên
                  </Button>
                  <Button
                    as={RouterLink}
                    to="/register"
                    variant="ghost"
                    colorScheme="blue"
                    onClick={mobileDrawer.onClose}
                  >
                    Đăng ký tài khoản
                  </Button>
                  <Button
                    as={RouterLink}
                    to="/admin/login"
                    colorScheme="blue"
                    leftIcon={<ShieldCheck size={16} />}
                    onClick={mobileDrawer.onClose}
                  >
                    Cổng HR
                  </Button>
                </>
              )}
            </Stack>
          </DrawerBody>
        </DrawerContent>
      </Drawer>

      {isLoggedIn && (
        <PublicProfileModal
          isOpen={profileModal.isOpen}
          onClose={profileModal.onClose}
          user={session.user}
        />
      )}
    </Flex>
  );
}
