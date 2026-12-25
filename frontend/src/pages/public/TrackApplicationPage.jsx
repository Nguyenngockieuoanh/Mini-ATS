import { useEffect, useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Divider,
  Flex,
  FormControl,
  FormLabel,
  Heading,
  HStack,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  Link,
  Progress,
  Spinner,
  Stack,
  Step,
  StepDescription,
  StepIcon,
  StepIndicator,
  StepNumber,
  Stepper,
  StepSeparator,
  StepStatus,
  StepTitle,
  Text
} from '@chakra-ui/react';
import {
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FileSearch,
  Hash,
  Mail,
  MapPin,
  Search,
  UserCheck
} from 'lucide-react';
import apiClient from '../../api/client';
import {
  formatDateTime,
  isHttpUrl,
  STAGE_META,
  STAGE_ORDER
} from '../../constants/stages';

const CURRENT_YEAR = new Date().getFullYear();

export default function TrackApplicationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [code, setCode] = useState(searchParams.get('code') || '');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState(null);

  async function lookup(targetCode, targetEmail) {
    const cleanCode = String(targetCode || '').trim().toUpperCase();
    const cleanEmail = String(targetEmail || '').trim().toLowerCase();
    if (!cleanCode || !cleanEmail) {
      setErrorMsg('Vui lòng nhập đầy đủ mã tra cứu và email');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setResult(null);
    try {
      const { data } = await apiClient.get('/applications/track', {
        params: { code: cleanCode, email: cleanEmail }
      });
      setResult(data);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || 'Không tìm thấy hồ sơ khớp với thông tin đã nhập'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const paramCode = searchParams.get('code');
    const paramEmail = searchParams.get('email');
    if (paramCode && paramEmail) {
      setCode(paramCode);
      setEmail(paramEmail);
      lookup(paramCode, paramEmail);
    }
  }, []);

  function handleSubmit(e) {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const cleanEmail = email.trim().toLowerCase();
    setSearchParams({ code: cleanCode, email: cleanEmail });
    lookup(cleanCode, cleanEmail);
  }

  const stageMeta = result ? STAGE_META[result.currentStage] || STAGE_META.applied : null;
  const activeStepIndex = result
    ? result.currentStage === 'rejected'
      ? -1
      : STAGE_ORDER.indexOf(result.currentStage)
    : 0;

  const onboardingTasks = result?.onboardingTasks || [];
  const onboardingDone = onboardingTasks.filter((t) => t.isDone).length;
  const onboardingPercent =
    onboardingTasks.length > 0 ? Math.round((onboardingDone / onboardingTasks.length) * 100) : 0;

  return (
    <Stack spacing={6} maxW="4xl" mx="auto">
      {/* Header Lookup Card */}
      <Box bg="white" p={{ base: 6, md: 8 }} borderRadius="2xl" border="1px solid" borderColor="gray.200" shadow="sm">
        <HStack spacing={3} mb={2}>
          <Flex
            w="42px"
            h="42px"
            borderRadius="xl"
            bg="blue.50"
            color="blue.600"
            align="center"
            justify="center"
          >
            <FileSearch size={22} />
          </Flex>
          <Box>
            <Heading size="lg" color="gray.900">
              Tra cứu trạng thái hồ sơ
            </Heading>
            <Text color="gray.500" fontSize="sm">
              Theo dõi tiến trình xét duyệt, lịch phỏng vấn và checklist nhận việc mọi lúc.
            </Text>
          </Box>
        </HStack>

        <Divider my={5} />

        <form onSubmit={handleSubmit}>
          <Stack direction={{ base: 'column', md: 'row' }} spacing={3.5} align={{ md: 'flex-end' }}>
            <FormControl isRequired>
              <FormLabel fontSize="sm" mb={1}>
                Mã tra cứu
              </FormLabel>
              <InputGroup>
                <InputLeftElement pointerEvents="none" color="gray.400">
                  <Hash size={15} />
                </InputLeftElement>
                <Input
                  placeholder={`APP-${CURRENT_YEAR}-0001`}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </InputGroup>
            </FormControl>

            <FormControl isRequired>
              <FormLabel fontSize="sm" mb={1}>
                Email ứng tuyển
              </FormLabel>
              <InputGroup>
                <InputLeftElement pointerEvents="none" color="gray.400">
                  <Mail size={15} />
                </InputLeftElement>
                <Input
                  type="email"
                  placeholder="ungvien@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </InputGroup>
            </FormControl>

            <Button
              type="submit"
              colorScheme="blue"
              bg="blue.600"
              _hover={{ bg: 'blue.700' }}
              px={8}
              leftIcon={<Search size={15} strokeWidth={1.7} />}
              isLoading={loading}
              flexShrink={0}
            >
              Tra cứu
            </Button>
          </Stack>
        </form>
      </Box>

      {loading && (
        <Box textAlign="center" py={12}>
          <Spinner size="lg" color="blue.500" thickness="3px" />
          <Text mt={2} fontSize="sm" color="gray.500">
            Đang tìm kiếm hồ sơ...
          </Text>
        </Box>
      )}

      {errorMsg && (
        <Alert status="error" borderRadius="xl">
          <AlertIcon />
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      )}

      {result && (
        <Box
          bg="white"
          borderRadius="2xl"
          border="1px solid"
          borderColor="gray.200"
          overflow="hidden"
          shadow="sm"
        >
          {/* Stage Top Banner */}
          <Box bg={stageMeta.bgSoft} borderBottom="1px solid" borderColor="gray.200" p={{ base: 5, md: 6 }}>
            <Flex justify="space-between" align={{ base: 'flex-start', sm: 'center' }} wrap="wrap" gap={3}>
              <Box>
                <HStack spacing={2} mb={1}>
                  <Badge colorScheme="gray" fontSize="xs" px={2} py={0.5} borderRadius="md">
                    {result.trackingCode}
                  </Badge>
                  <Text fontSize="xs" color="gray.500">
                    Nộp ngày {formatDateTime(result.createdAt)}
                  </Text>
                </HStack>
                <Heading size="md" color="gray.900">
                  {result.job?.title || 'Vị trí tuyển dụng'}
                </Heading>
                <Text fontSize="sm" color="gray.600" mt={1}>
                  Ứng viên: <strong>{result.candidate?.fullName}</strong>
                  {result.job?.department ? ` • ${result.job.department}` : ''}
                </Text>
              </Box>
              <Badge
                colorScheme={stageMeta.chakraColor}
                fontSize="sm"
                px={4}
                py={1.5}
                borderRadius="full"
                fontWeight="700"
              >
                {stageMeta.label}
              </Badge>
            </Flex>
          </Box>

          <Stack spacing={6} p={{ base: 5, md: 6 }}>
            {/* Stepper Progress */}
            <Box>
              <Heading size="sm" mb={4} color="gray.800">
                Tiến trình tuyển dụng
              </Heading>
              {result.currentStage === 'rejected' ? (
                <Alert status="error" borderRadius="xl">
                  <AlertIcon />
                  <AlertDescription>
                    Hồ sơ của bạn hiện chưa phù hợp với vị trí này. Cảm ơn bạn đã quan tâm và chúc
                    bạn nhiều thành công trong chặng đường sắp tới!
                  </AlertDescription>
                </Alert>
              ) : (
                <Box overflowX="auto" pb={2}>
                  <Stepper index={activeStepIndex} colorScheme="blue" size="sm" minW="420px">
                    {STAGE_ORDER.map((stageKey) => (
                      <Step key={stageKey}>
                        <StepIndicator>
                          <StepStatus
                            complete={<StepIcon />}
                            incomplete={<StepNumber />}
                            active={<StepNumber />}
                          />
                        </StepIndicator>
                        <Box flexShrink={0}>
                          <StepTitle>{STAGE_META[stageKey].label}</StepTitle>
                          <StepDescription display={{ base: 'none', sm: 'block' }} fontSize="xs">
                            {STAGE_META[stageKey].description}
                          </StepDescription>
                        </Box>
                        <StepSeparator />
                      </Step>
                    ))}
                  </Stepper>
                </Box>
              )}
            </Box>

            {/* Interview Card */}
            {result.interview && (
              <Box bg="blue.50" p={5} borderRadius="xl" border="1px solid" borderColor="blue.100">
                <HStack spacing={2} mb={3} color="blue.700">
                  <Icon as={CalendarClock} boxSize={5} />
                  <Heading size="sm">Thông tin lịch phỏng vấn</Heading>
                </HStack>
                <Stack spacing={2} fontSize="sm" color="gray.700">
                  <HStack>
                    <Text fontWeight="600" minW="130px">
                      Thời gian:
                    </Text>
                    <Text>{formatDateTime(result.interview.scheduledAt)}</Text>
                  </HStack>
                  <HStack align="flex-start">
                    <Text fontWeight="600" minW="130px">
                      Địa điểm / Link:
                    </Text>
                    {isHttpUrl(result.interview.locationOrLink) ? (
                      <Link
                        href={result.interview.locationOrLink}
                        isExternal
                        color="blue.600"
                        fontWeight="600"
                        display="inline-flex"
                        alignItems="center"
                        gap={1}
                      >
                        Tham gia phỏng vấn online <ExternalLink size={13} />
                      </Link>
                    ) : (
                      <HStack spacing={1}>
                        <MapPin size={14} />
                        <Text>{result.interview.locationOrLink || 'Đang cập nhật'}</Text>
                      </HStack>
                    )}
                  </HStack>
                  {result.interview.interviewerName && (
                    <HStack>
                      <Text fontWeight="600" minW="130px">
                        Người phỏng vấn:
                      </Text>
                      <HStack spacing={1}>
                        <UserCheck size={14} />
                        <Text>{result.interview.interviewerName}</Text>
                      </HStack>
                    </HStack>
                  )}
                </Stack>
              </Box>
            )}

            {/* Onboarding Checklist */}
            {result.currentStage === 'hired' && onboardingTasks.length > 0 && (
              <Box bg="green.50" p={5} borderRadius="xl" border="1px solid" borderColor="green.100">
                <Flex justify="space-between" align="center" mb={2} wrap="wrap" gap={2}>
                  <HStack spacing={2} color="green.700">
                    <Icon as={CheckCircle2} boxSize={5} />
                    <Heading size="sm">Checklist nhận việc (Onboarding)</Heading>
                  </HStack>
                  <Badge colorScheme="green" borderRadius="full" px={2.5} py={0.5}>
                    {onboardingDone}/{onboardingTasks.length} hoàn thành ({onboardingPercent}%)
                  </Badge>
                </Flex>
                <Progress
                  value={onboardingPercent}
                  colorScheme="green"
                  size="sm"
                  borderRadius="full"
                  mb={4}
                />
                <Stack spacing={2.5}>
                  {onboardingTasks.map((task) => (
                    <HStack
                      key={task._id}
                      bg="white"
                      px={3.5}
                      py={2.5}
                      borderRadius="lg"
                      border="1px solid"
                      borderColor="green.100"
                      fontSize="sm"
                    >
                      <Badge colorScheme={task.isDone ? 'green' : 'gray'} borderRadius="full">
                        {task.isDone ? 'Hoàn thành' : 'Chờ xử lý'}
                      </Badge>
                      <Text
                        textDecoration={task.isDone ? 'line-through' : 'none'}
                        color={task.isDone ? 'gray.500' : 'gray.800'}
                      >
                        {task.title}
                      </Text>
                    </HStack>
                  ))}
                </Stack>
              </Box>
            )}

            {/* Timeline History */}
            {result.stageHistory?.length > 0 && (
              <Box>
                <Heading size="sm" mb={3.5} color="gray.800">
                  Lịch sử cập nhật
                </Heading>
                <Stack spacing={2.5}>
                  {[...result.stageHistory].reverse().map((item, idx) => {
                    const itemMeta = STAGE_META[item.stage] || STAGE_META.applied;
                    return (
                      <Flex
                        key={`${item.stage}-${idx}`}
                        justify="space-between"
                        align={{ base: 'flex-start', sm: 'center' }}
                        direction={{ base: 'column', sm: 'row' }}
                        gap={2}
                        p={3.5}
                        bg="gray.50"
                        borderRadius="xl"
                        border="1px solid"
                        borderColor="gray.100"
                      >
                        <HStack spacing={2.5} flexWrap="wrap">
                          <Badge colorScheme={itemMeta.chakraColor} borderRadius="full" px={2.5}>
                            {itemMeta.label}
                          </Badge>
                          <Text fontSize="sm" color="gray.700">
                            {item.note}
                          </Text>
                        </HStack>
                        <Text fontSize="xs" color="gray.500" flexShrink={0}>
                          {formatDateTime(item.changedAt)}
                        </Text>
                      </Flex>
                    );
                  })}
                </Stack>
              </Box>
            )}

            <Divider />

            <Flex justify="space-between" align="center" wrap="wrap" gap={2}>
              <Text fontSize="xs" color="gray.500">
                Có thắc mắc về hồ sơ? Liên hệ <strong>hr@company.com</strong>.
              </Text>
              <Button as={RouterLink} to="/" size="sm" variant="outline" colorScheme="blue">
                Xem thêm vị trí khác
              </Button>
            </Flex>
          </Stack>
        </Box>
      )}
    </Stack>
  );
}
