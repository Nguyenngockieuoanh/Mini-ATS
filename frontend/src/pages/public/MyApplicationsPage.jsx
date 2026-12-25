import { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, Navigate } from 'react-router-dom';
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Card,
  CardBody,
  Divider,
  Flex,
  Heading,
  HStack,
  Progress,
  SimpleGrid,
  Spinner,
  Stack,
  Tab,
  TabList,
  Tabs,
  Text
} from '@chakra-ui/react';
import {
  ArrowRight,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  FileText,
  FolderKanban
} from 'lucide-react';
import apiClient, { BACKEND_ORIGIN } from '../../api/client';
import {
  ALL_STAGES,
  formatDateTime,
  STAGE_META,
  STAGE_ORDER
} from '../../constants/stages';
import { getStoredToken, getStoredUser } from '../../utils/auth';

export default function MyApplicationsPage() {
  const token = getStoredToken();
  const user = getStoredUser();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [stageTab, setStageTab] = useState('all');

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    setErrorMsg('');
    apiClient
      .get('/applications/mine')
      .then(({ data }) => setApplications(data))
      .catch((err) => {
        setErrorMsg(err.response?.data?.message || 'Không thể tải danh sách hồ sơ của bạn');
      })
      .finally(() => setLoading(false));
  }, [token]);

  const stats = useMemo(() => {
    return {
      total: applications.length,
      interview: applications.filter((a) => a.currentStage === 'interview').length,
      positive: applications.filter((a) => a.currentStage === 'offer' || a.currentStage === 'hired').length
    };
  }, [applications]);

  const filtered = useMemo(() => {
    if (stageTab === 'all') return applications;
    return applications.filter((a) => a.currentStage === stageTab);
  }, [applications, stageTab]);

  if (!token) {
    return <Navigate to="/login?redirect=/my-applications" replace />;
  }

  return (
    <Stack spacing={6}>
      {/* Header Banner */}
      <Box bg="white" p={{ base: 5, md: 6 }} borderRadius="2xl" border="1px solid" borderColor="gray.200">
        <Flex justify="space-between" align={{ base: 'flex-start', md: 'center' }} wrap="wrap" gap={4}>
          <HStack spacing={3}>
            <Flex
              w="46px"
              h="46px"
              borderRadius="xl"
              bg="blue.50"
              color="blue.600"
              align="center"
              justify="center"
            >
              <FolderKanban size={22} />
            </Flex>
            <Box>
              <Heading size="lg" color="gray.900">
                Hồ sơ ứng tuyển của tôi
              </Heading>
              <Text color="gray.500" fontSize="sm">
                Xin chào <strong>{user?.fullName}</strong> ({user?.email})
              </Text>
            </Box>
          </HStack>

          <Button
            as={RouterLink}
            to="/"
            colorScheme="blue"
            size="sm"
            leftIcon={<Briefcase size={15} />}
          >
            Tìm việc làm mới
          </Button>
        </Flex>
      </Box>

      {/* Personal Stats */}
      <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={4}>
        <Box bg="white" p={5} borderRadius="2xl" border="1px solid" borderColor="gray.200">
          <HStack spacing={3}>
            <Flex w="40px" h="40px" borderRadius="xl" bg="blue.50" color="blue.600" align="center" justify="center">
              <FileText size={18} />
            </Flex>
            <Box>
              <Text fontSize="xs" color="gray.500">
                Tổng hồ sơ đã nộp
              </Text>
              <Heading size="md" color="gray.900">
                {stats.total}
              </Heading>
            </Box>
          </HStack>
        </Box>
        <Box bg="white" p={5} borderRadius="2xl" border="1px solid" borderColor="gray.200">
          <HStack spacing={3}>
            <Flex w="40px" h="40px" borderRadius="xl" bg="purple.50" color="purple.600" align="center" justify="center">
              <CalendarClock size={18} />
            </Flex>
            <Box>
              <Text fontSize="xs" color="gray.500">
                Đang ở vòng phỏng vấn
              </Text>
              <Heading size="md" color="purple.700">
                {stats.interview}
              </Heading>
            </Box>
          </HStack>
        </Box>
        <Box bg="white" p={5} borderRadius="2xl" border="1px solid" borderColor="gray.200">
          <HStack spacing={3}>
            <Flex w="40px" h="40px" borderRadius="xl" bg="green.50" color="green.600" align="center" justify="center">
              <CheckCircle2 size={18} />
            </Flex>
            <Box>
              <Text fontSize="xs" color="gray.500">
                Đề nghị / Đã nhận việc
              </Text>
              <Heading size="md" color="green.700">
                {stats.positive}
              </Heading>
            </Box>
          </HStack>
        </Box>
      </SimpleGrid>

      {errorMsg && (
        <Alert status="error" borderRadius="xl">
          <AlertIcon />
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      )}

      {/* Stage Filter Tabs */}
      {!loading && applications.length > 0 && (
        <Box overflowX="auto">
          <Tabs
            variant="soft-rounded"
            colorScheme="blue"
            size="sm"
            onChange={(idx) => setStageTab(idx === 0 ? 'all' : ALL_STAGES[idx - 1])}
          >
            <TabList gap={1.5} minW="max-content">
              <Tab bg="white" border="1px solid" borderColor="gray.200">
                Tất cả ({applications.length})
              </Tab>
              {ALL_STAGES.map((stage) => {
                const count = applications.filter((a) => a.currentStage === stage).length;
                return (
                  <Tab key={stage} bg="white" border="1px solid" borderColor="gray.200">
                    {STAGE_META[stage].label} ({count})
                  </Tab>
                );
              })}
            </TabList>
          </Tabs>
        </Box>
      )}

      {loading ? (
        <Box textAlign="center" py={14}>
          <Spinner size="lg" color="blue.500" thickness="3px" />
        </Box>
      ) : filtered.length === 0 ? (
        <Box
          bg="white"
          p={10}
          borderRadius="2xl"
          textAlign="center"
          border="1px dashed"
          borderColor="gray.300"
        >
          <Heading size="sm" color="gray.800" mb={2}>
            {applications.length === 0
              ? 'Bạn chưa nộp hồ sơ ứng tuyển nào'
              : 'Không có hồ sơ nào ở vòng này'}
          </Heading>
          <Text color="gray.500" fontSize="sm" mb={5}>
            {applications.length === 0
              ? 'Hãy khám phá các vị trí đang mở và nộp CV PDF trực tuyến.'
              : 'Chuyển sang tab khác để xem các hồ sơ còn lại.'}
          </Text>
          {applications.length === 0 && (
            <Button as={RouterLink} to="/" colorScheme="blue">
              Khám phá việc làm đang mở
            </Button>
          )}
        </Box>
      ) : (
        <Stack spacing={4}>
          {filtered.map((app) => {
            const stageMeta = STAGE_META[app.currentStage] || STAGE_META.applied;
            const trackHref = `/track?code=${encodeURIComponent(
              app.trackingCode
            )}&email=${encodeURIComponent(app.candidate?.email || '')}`;
            const onboardingTasks = app.onboardingTasks || [];
            const onboardingDone = onboardingTasks.filter((t) => t.isDone).length;
            const progressPercent =
              app.currentStage === 'rejected'
                ? 100
                : ((STAGE_ORDER.indexOf(app.currentStage) + 1) / STAGE_ORDER.length) * 100;

            return (
              <Card
                key={app._id}
                variant="outline"
                bg="white"
                borderRadius="2xl"
                borderColor="gray.200"
              >
                <CardBody p={{ base: 5, md: 6 }}>
                  <Stack spacing={3.5}>
                    <Flex justify="space-between" align="flex-start" wrap="wrap" gap={2}>
                      <Box>
                        <Text fontSize="xs" color="gray.500">
                          Mã hồ sơ: <strong>{app.trackingCode}</strong> • Nộp ngày{' '}
                          {formatDateTime(app.createdAt)}
                        </Text>
                        <Heading size="md" mt={1} color="gray.900">
                          {app.job?.title || 'Vị trí tuyển dụng'}
                        </Heading>
                        {app.job && (
                          <HStack spacing={2} mt={1.5} wrap="wrap">
                            <Badge colorScheme="blue" borderRadius="full">
                              {app.job.department}
                            </Badge>
                            <Badge colorScheme="purple" borderRadius="full">
                              {app.job.level}
                            </Badge>
                            {app.job.location && (
                              <Badge colorScheme="gray" borderRadius="full">
                                {app.job.location}
                              </Badge>
                            )}
                          </HStack>
                        )}
                      </Box>
                      <Badge
                        colorScheme={stageMeta.chakraColor}
                        fontSize="sm"
                        px={3.5}
                        py={1}
                        borderRadius="full"
                      >
                        {stageMeta.label}
                      </Badge>
                    </Flex>

                    <Box>
                      <Progress
                        value={progressPercent}
                        colorScheme={app.currentStage === 'rejected' ? 'red' : stageMeta.chakraColor}
                        size="xs"
                        borderRadius="full"
                      />
                    </Box>

                    {app.interview && (
                      <Box
                        bg="blue.50"
                        p={3.5}
                        borderRadius="xl"
                        border="1px solid"
                        borderColor="blue.100"
                        fontSize="sm"
                      >
                        <Text fontWeight="700" color="blue.700">
                          Lịch phỏng vấn: {formatDateTime(app.interview.scheduledAt)}
                        </Text>
                        <Text color="gray.700" fontSize="xs" mt={0.5}>
                          Địa điểm / Link: {app.interview.locationOrLink || 'Đang cập nhật'}
                        </Text>
                      </Box>
                    )}

                    {app.currentStage === 'hired' && onboardingTasks.length > 0 && (
                      <Box
                        bg="green.50"
                        p={3.5}
                        borderRadius="xl"
                        border="1px solid"
                        borderColor="green.100"
                        fontSize="sm"
                      >
                        <Text fontWeight="700" color="green.700">
                          Checklist nhận việc: {onboardingDone}/{onboardingTasks.length} đầu việc đã hoàn thành
                        </Text>
                      </Box>
                    )}

                    <Divider />

                    <HStack spacing={3} wrap="wrap">
                      <Button
                        as={RouterLink}
                        to={trackHref}
                        colorScheme="blue"
                        size="sm"
                        rightIcon={<ArrowRight size={14} />}
                      >
                        Xem tiến trình chi tiết
                      </Button>
                      <Button
                        as="a"
                        href={`${BACKEND_ORIGIN}${app.candidate?.cvUrl}`}
                        target="_blank"
                        rel="noreferrer"
                        variant="outline"
                        size="sm"
                        leftIcon={<FileText size={14} />}
                      >
                        Xem CV đã nộp (PDF)
                      </Button>
                    </HStack>
                  </Stack>
                </CardBody>
              </Card>
            );
          })}
        </Stack>
      )}
    </Stack>
  );
}
