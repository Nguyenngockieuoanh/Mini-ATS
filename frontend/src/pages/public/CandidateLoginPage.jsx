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
import { Eye, EyeOff, Lock, LogIn, Mail } from 'lucide-react';
import apiClient from '../../api/client';
import { saveAuthSession } from '../../utils/auth';

export default function CandidateLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const { data } = await apiClient.post('/auth/login', {
        email: email.trim(),
        password
      });
      saveAuthSession(data.token, data.user);
      if (data.user?.role === 'hr') {
        navigate('/admin/dashboard');
      } else {
        navigate(redirectTo.startsWith('/') ? redirectTo : '/my-applications');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  }

  const registerHref = redirectTo
    ? `/register?redirect=${encodeURIComponent(redirectTo)}`
    : '/register';

  return (
    <Box maxW="md" mx="auto" py={{ base: 6, md: 10 }}>
      <Box
        bg="white"
        p={{ base: 6, md: 8 }}
        borderRadius="2xl"
        border="1px solid"
        borderColor="gray.200"
        shadow="sm"
      >
        <Stack spacing={1.5} mb={6} textAlign="center">
          <Flex
            w="46px"
            h="46px"
            mx="auto"
            mb={2}
            borderRadius="xl"
            bg="blue.50"
            color="blue.600"
            align="center"
            justify="center"
          >
            <LogIn size={20} strokeWidth={1.7} />
          </Flex>
          <Heading size="md" color="gray.900" fontWeight="600">
            Đăng nhập ứng viên
          </Heading>
          <Text fontSize="sm" color="gray.500">
            Quản lý hồ sơ đã nộp và theo dõi lịch phỏng vấn của bạn
          </Text>
        </Stack>

        {errorMsg && (
          <Alert status="error" borderRadius="xl" mb={4} fontSize="sm">
            <AlertIcon />
            <AlertDescription>{errorMsg}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <Stack spacing={4}>
            <FormControl isRequired>
              <FormLabel fontSize="sm" fontWeight="500" mb={1.5} color="gray.700">
                Email
              </FormLabel>
              <InputGroup>
                <InputLeftElement pointerEvents="none" color="gray.400">
                  <Mail size={16} strokeWidth={1.65} />
                </InputLeftElement>
                <Input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </InputGroup>
            </FormControl>

            <FormControl isRequired>
              <FormLabel fontSize="sm" fontWeight="500" mb={1.5} color="gray.700">
                Mật khẩu
              </FormLabel>
              <InputGroup>
                <InputLeftElement pointerEvents="none" color="gray.400">
                  <Lock size={16} strokeWidth={1.65} />
                </InputLeftElement>
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Nhập mật khẩu"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <InputRightElement>
                  <IconButton
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    icon={
                      showPassword ? (
                        <EyeOff size={15} strokeWidth={1.65} />
                      ) : (
                        <Eye size={15} strokeWidth={1.65} />
                      )
                    }
                    size="xs"
                    variant="ghost"
                    color="gray.500"
                    onClick={() => setShowPassword((prev) => !prev)}
                  />
                </InputRightElement>
              </InputGroup>
            </FormControl>

            <Button
              type="submit"
              size="md"
              h="44px"
              colorScheme="blue"
              bg="blue.600"
              _hover={{ bg: 'blue.700' }}
              width="full"
              isLoading={loading}
              mt={1}
            >
              Đăng nhập
            </Button>
          </Stack>
        </form>

        <Text fontSize="sm" textAlign="center" mt={6} color="gray.500">
          Chưa có tài khoản?{' '}
          <Link as={RouterLink} to={registerHref} color="blue.600" fontWeight="600">
            Đăng ký tài khoản
          </Link>
        </Text>
      </Box>
    </Box>
  );
}
