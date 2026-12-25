import { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Button,
  Card,
  CardBody,
  CardFooter,
  Flex,
  Heading,
  HStack,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  Select,
  SimpleGrid,
  Skeleton,
  SkeletonText,
  Stack,
  Tag,
  Text,
  Wrap,
  WrapItem
} from '@chakra-ui/react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  RotateCcw,
  Search,
  Sparkles,
  Users,
  Wallet
} from 'lucide-react';
import apiClient from '../../api/client';
import {
  daysUntil,
  DEFAULT_DEPARTMENTS,
  EMPLOYMENT_TYPE_OPTIONS,
  formatDate,
  LEVEL_OPTIONS
} from '../../constants/stages';

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Nộp CV trực tuyến',
    desc: 'Chọn vị trí phù hợp, đính kèm CV PDF trong 1 phút và nhận ngay mã tra cứu.',
    icon: FileText
  },
  {
    step: '02',
    title: 'Sàng lọc & Phỏng vấn',
    desc: 'Đội ngũ HR xem xét hồ sơ và cập nhật lịch phỏng vấn trực tiếp qua email & hệ thống.',
    icon: CalendarClock
  },
  {
    step: '03',
    title: 'Đề nghị nhận việc',
    desc: 'Trao đổi rõ ràng về lộ trình phát triển, chế độ phúc lợi và thư mời nhận việc.',
    icon: Sparkles
  },
  {
    step: '04',
    title: 'Onboarding chuyên nghiệp',
    desc: 'Checklist hội nhập bài bản giúp bạn nhanh chóng bắt nhịp cùng đội ngũ mới.',
    icon: CheckCircle2
  }
];

export default function JobsPage() {
  const [jobs, setJobs] = useState([]);
  const [departments, setDepartments] = useState(DEFAULT_DEPARTMENTS);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [keyword, setKeyword] = useState('');
  const [department, setDepartment] = useState('all');
  const [level, setLevel] = useState('all');
  const [employmentType, setEmploymentType] = useState('all');
  const [sort, setSort] = useState('newest');

  async function fetchJobs(overrides = {}) {
    const params = {
      q: overrides.q ?? keyword,
      department: overrides.department ?? department,
      level: overrides.level ?? level,
      employmentType: overrides.employmentType ?? employmentType,
      sort: overrides.sort ?? sort
    };

    setLoading(true);
    setErrorMsg('');
    try {
      const { data } = await apiClient.get('/jobs', { params });
      setJobs(data);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Không thể tải danh sách việc làm');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchJobs({ q: '', department: 'all', level: 'all', employmentType: 'all', sort: 'newest' });
    apiClient
      .get('/jobs/departments')
      .then(({ data }) => {
        if (Array.isArray(data) && data.length > 0) {
          setDepartments(data);
        }
      })
      .catch(() => {});
  }, []);

  const hasFilters =
    Boolean(keyword.trim()) ||
    department !== 'all' ||
    level !== 'all' ||
    employmentType !== 'all' ||
    sort !== 'newest';

  const activeDepartmentCount = useMemo(() => {
    return new Set(jobs.map((j) => j.department).filter(Boolean)).size;
  }, [jobs]);

  function handleSearch(e) {
    e.preventDefault();
    fetchJobs({ q: keyword });
  }

  function handleReset() {
    setKeyword('');
    setDepartment('all');
    setLevel('all');
    setEmploymentType('all');
    setSort('newest');
    fetchJobs({ q: '', department: 'all', level: 'all', employmentType: 'all', sort: 'newest' });
  }

  return (
    <Stack spacing={10}>
      {/* Hero Section */}
      <Box
        className="ats-hero-bg"
        borderRadius="2xl"
        color="white"
        position="relative"
        overflow="hidden"
        px={{ base: 6, md: 10 }}
        py={{ base: 10, md: 12 }}
        shadow="xl"
      >
        <Box className="ats-dot-grid" position="absolute" inset={0} opacity={0.45} pointerEvents="none" />
        <Stack spacing={6} position="relative" zIndex={1}>
          <Stack spacing={3} maxW="3xl">
            <HStack
              spacing={2}
              bg="whiteAlpha.200"
              backdropFilter="blur(8px)"
              border="1px solid"
              borderColor="whiteAlpha.300"
              px={3.5}
              py={1}
              borderRadius="full"
              alignSelf="flex-start"
            >
              <Sparkles size={14} />
              <Text fontSize="xs" fontWeight="700" letterSpacing="wide">
                CỔNG TUYỂN DỤNG CHÍNH THỨC • MINI ATS
              </Text>
            </HStack>

            <Heading
              fontSize={{ base: '2xl', sm: '3xl', md: '4xl' }}
              fontWeight="700"
              lineHeight="1.22"
              letterSpacing="-0.02em"
            >
              Tìm kiếm cơ hội nghề nghiệp &amp;{' '}
              <Box as="span" color="blue.200">
                bứt phá cùng chúng tôi
              </Box>
            </Heading>

            <Text color="whiteAlpha.800" fontSize={{ base: 'sm', md: 'md' }} maxW="2xl">
              Ứng tuyển trực tuyến nhanh chóng với CV PDF, nhận mã tra cứu tức thì và theo dõi minh
              bạch từng vòng phỏng vấn ngay trên hệ thống.
            </Text>
          </Stack>

          {/* Elevated Search Bar */}
          <Box
            as="form"
            onSubmit={handleSearch}
            bg="white"
            p={2.5}
            borderRadius="xl"
            shadow="2xl"
            color="gray.800"
          >
            <Stack direction={{ base: 'column', lg: 'row' }} spacing={2.5}>
              <InputGroup flex={2}>
                <InputLeftElement pointerEvents="none" h="full">
                  <Search size={17} color="#64748b" />
                </InputLeftElement>
                <Input
                  placeholder="Tìm vị trí, kỹ năng, địa điểm..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  borderColor="gray.200"
                  size="lg"
                  fontSize="sm"
                />
              </InputGroup>

              <Select
                flex={1}
                minW={{ lg: '190px' }}
                size="lg"
                fontSize="sm"
                value={department}
                borderColor="gray.200"
                onChange={(e) => {
                  const next = e.target.value;
                  setDepartment(next);
                  fetchJobs({ department: next });
                }}
              >
                <option value="all">Tất cả phòng ban</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </Select>

              <Select
                flex={0.8}
                minW={{ lg: '150px' }}
                size="lg"
                fontSize="sm"
                value={level}
                borderColor="gray.200"
                onChange={(e) => {
                  const next = e.target.value;
                  setLevel(next);
                  fetchJobs({ level: next });
                }}
              >
                <option value="all">Mọi cấp bậc</option>
                {LEVEL_OPTIONS.map((lv) => (
                  <option key={lv} value={lv}>
                    {lv}
                  </option>
                ))}
              </Select>

              <Button
                type="submit"
                size="lg"
                px={8}
                fontSize="sm"
                colorScheme="blue"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                leftIcon={<Search size={15} strokeWidth={1.7} />}
                flexShrink={0}
              >
                Tìm việc
              </Button>
            </Stack>
          </Box>

          {/* Hero Quick Metrics */}
          <HStack spacing={{ base: 4, md: 8 }} wrap="wrap" pt={1} fontSize="sm" color="whiteAlpha.900">
            <HStack spacing={2}>
              <Briefcase size={15} />
              <Text>
                <strong>{jobs.length}</strong> vị trí đang hiển thị
              </Text>
            </HStack>
            <HStack spacing={2}>
              <Building2 size={15} />
              <Text>
                <strong>{activeDepartmentCount || departments.length}</strong> phòng ban tuyển dụng
              </Text>
            </HStack>
            <HStack spacing={2}>
              <Clock size={15} />
              <Text>Nộp hồ sơ chỉ trong 2 phút</Text>
            </HStack>
          </HStack>
        </Stack>
      </Box>

      {/* Filter Toolbar */}
      <Flex justify="space-between" align={{ base: 'flex-start', md: 'center' }} wrap="wrap" gap={4}>
        <Wrap spacing={2} align="center">
          <WrapItem>
            <Text fontSize="sm" fontWeight="600" color="gray.600" mr={1}>
              Hình thức:
            </Text>
          </WrapItem>
          {['all', ...EMPLOYMENT_TYPE_OPTIONS].map((type) => {
            const active = employmentType === type;
            return (
              <WrapItem key={type}>
                <Button
                  size="sm"
                  borderRadius="full"
                  variant={active ? 'solid' : 'outline'}
                  colorScheme={active ? 'blue' : 'gray'}
                  bg={active ? 'blue.600' : 'white'}
                  borderColor={active ? 'blue.600' : 'gray.200'}
                  onClick={() => {
                    setEmploymentType(type);
                    fetchJobs({ employmentType: type });
                  }}
                >
                  {type === 'all' ? 'Tất cả' : type}
                </Button>
              </WrapItem>
            );
          })}
        </Wrap>

        <HStack spacing={2.5} flexWrap="wrap">
          {hasFilters && (
            <Button
              size="sm"
              variant="ghost"
              colorScheme="gray"
              leftIcon={<RotateCcw size={14} />}
              onClick={handleReset}
            >
              Xóa bộ lọc
            </Button>
          )}
          <HStack spacing={2}>
            <Text fontSize="sm" color="gray.500" whiteSpace="nowrap">
              Sắp xếp:
            </Text>
            <Select
              size="sm"
              bg="white"
              borderRadius="lg"
              w="160px"
              value={sort}
              onChange={(e) => {
                const next = e.target.value;
                setSort(next);
                fetchJobs({ sort: next });
              }}
            >
              <option value="newest">Mới nhất</option>
              <option value="deadline">Sắp hết hạn</option>
              <option value="title">Theo tên (A–Z)</option>
            </Select>
          </HStack>
        </HStack>
      </Flex>

      {errorMsg && (
        <Alert status="error" borderRadius="xl">
          <AlertIcon />
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      )}

      {/* Job Cards Grid */}
      {loading ? (
        <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={5}>
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <Card key={idx} variant="outline" bg="white" borderRadius="2xl" borderColor="gray.200">
              <CardBody>
                <Skeleton height="20px" width="60%" mb={4} borderRadius="md" />
                <Skeleton height="24px" width="90%" mb={3} borderRadius="md" />
                <SkeletonText noOfLines={3} spacing={2.5} skeletonHeight="3" />
              </CardBody>
              <CardFooter pt={0}>
                <Skeleton height="36px" width="full" borderRadius="lg" />
              </CardFooter>
            </Card>
          ))}
        </SimpleGrid>
      ) : jobs.length === 0 ? (
        <Box
          bg="white"
          py={14}
          px={6}
          borderRadius="2xl"
          textAlign="center"
          border="1px dashed"
          borderColor="gray.300"
        >
          <Flex
            w="56px"
            h="56px"
            mx="auto"
            mb={4}
            borderRadius="2xl"
            bg="blue.50"
            color="blue.600"
            align="center"
            justify="center"
          >
            <Search size={24} />
          </Flex>
          <Heading size="md" mb={2} color="gray.800">
            Không tìm thấy vị trí phù hợp
          </Heading>
          <Text color="gray.500" fontSize="sm" maxW="md" mx="auto" mb={5}>
            Hãy thử thay đổi từ khóa tìm kiếm hoặc bỏ bớt các điều kiện lọc để xem thêm cơ hội việc
            làm đang mở.
          </Text>
          <Button colorScheme="blue" leftIcon={<RotateCcw size={15} />} onClick={handleReset}>
            Xem tất cả việc làm
          </Button>
        </Box>
      ) : (
        <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={5}>
          {jobs.map((job) => {
            const leftDays = daysUntil(job.deadline);
            const isClosingSoon = leftDays !== null && leftDays >= 0 && leftDays <= 7;
            const isExpired = leftDays !== null && leftDays < 0;

            return (
              <Card
                key={job._id}
                className="ats-job-card"
                variant="outline"
                bg="white"
                borderRadius="2xl"
                borderColor="gray.200"
                overflow="hidden"
                display="flex"
                flexDirection="column"
              >
                <CardBody pb={4}>
                  <Flex justify="space-between" align="flex-start" gap={2} mb={3}>
                    <Wrap spacing={1.5}>
                      <WrapItem>
                        <Badge
                          colorScheme="blue"
                          variant="subtle"
                          px={2.5}
                          py={0.5}
                          borderRadius="full"
                          fontSize="xs"
                          textTransform="none"
                        >
                          {job.department}
                        </Badge>
                      </WrapItem>
                      <WrapItem>
                        <Badge
                          colorScheme="purple"
                          variant="subtle"
                          px={2.5}
                          py={0.5}
                          borderRadius="full"
                          fontSize="xs"
                          textTransform="none"
                        >
                          {job.level}
                        </Badge>
                      </WrapItem>
                    </Wrap>

                    {isClosingSoon && (
                      <Tag colorScheme="orange" size="sm" borderRadius="full" flexShrink={0}>
                        Còn {leftDays === 0 ? 'hôm nay' : `${leftDays} ngày`}
                      </Tag>
                    )}
                    {isExpired && (
                      <Tag colorScheme="red" size="sm" borderRadius="full" flexShrink={0}>
                        Hết hạn
                      </Tag>
                    )}
                  </Flex>

                  <Heading
                    as={RouterLink}
                    to={`/jobs/${job._id}`}
                    size="md"
                    color="gray.900"
                    lineHeight="1.35"
                    display="block"
                    mb={3}
                    _hover={{ color: 'blue.600', textDecoration: 'none' }}
                  >
                    {job.title}
                  </Heading>

                  <Stack spacing={1.5} fontSize="sm" color="gray.600" mb={3.5}>
                    <HStack spacing={2}>
                      <Icon as={Wallet} boxSize={4} color="green.600" />
                      <Text fontWeight="700" color="green.700">
                        {job.salaryRange || 'Thỏa thuận'}
                      </Text>
                    </HStack>
                    <HStack spacing={2}>
                      <Icon as={MapPin} boxSize={4} color="gray.400" />
                      <Text noOfLines={1}>{job.location || 'TP. Hồ Chí Minh'}</Text>
                    </HStack>
                    <HStack spacing={4} wrap="wrap">
                      <HStack spacing={1.5}>
                        <Icon as={Briefcase} boxSize={3.5} color="gray.400" />
                        <Text fontSize="xs">{job.employmentType}</Text>
                      </HStack>
                      <HStack spacing={1.5}>
                        <Icon as={Users} boxSize={3.5} color="gray.400" />
                        <Text fontSize="xs">Tuyển {job.vacancies || 1} người</Text>
                      </HStack>
                    </HStack>
                  </Stack>

                  <Text fontSize="sm" color="gray.500" noOfLines={2} lineHeight="1.6">
                    {job.description}
                  </Text>
                </CardBody>

                <CardFooter
                  pt={3}
                  pb={4}
                  borderTop="1px solid"
                  borderColor="gray.100"
                  bg="gray.50"
                  justify="space-between"
                  align="center"
                  gap={2}
                >
                  <Text fontSize="xs" color="gray.500">
                    {job.deadline ? `Hạn: ${formatDate(job.deadline)}` : 'Đang mở tuyển'}
                  </Text>
                  <Button
                    as={RouterLink}
                    to={`/jobs/${job._id}`}
                    size="sm"
                    colorScheme="blue"
                    rightIcon={<ArrowRight size={14} />}
                  >
                    Ứng tuyển
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </SimpleGrid>
      )}

      {/* Hiring Process Strip */}
      <Box bg="white" border="1px solid" borderColor="gray.200" borderRadius="2xl" p={{ base: 6, md: 8 }}>
        <Stack spacing={1} textAlign="center" mb={7}>
          <Text fontSize="xs" fontWeight="700" color="blue.600" textTransform="uppercase" letterSpacing="wider">
            Minh bạch &amp; Chuyên nghiệp
          </Text>
          <Heading size="lg" color="gray.900">
            Quy trình tuyển dụng 4 bước
          </Heading>
          <Text fontSize="sm" color="gray.500" maxW="xl" mx="auto">
            Mọi bước đều được cập nhật tự động để bạn chủ động sắp xếp thời gian và nắm rõ kết quả.
          </Text>
        </Stack>

        <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={5}>
          {PROCESS_STEPS.map((item) => (
            <Box
              key={item.step}
              p={5}
              borderRadius="xl"
              bg="gray.50"
              border="1px solid"
              borderColor="gray.100"
            >
              <Flex justify="space-between" align="center" mb={3}>
                <Flex
                  w="40px"
                  h="40px"
                  borderRadius="xl"
                  bg="blue.50"
                  color="blue.600"
                  align="center"
                  justify="center"
                >
                  <item.icon size={20} />
                </Flex>
                <Text fontSize="2xl" fontWeight="700" color="gray.200">
                  {item.step}
                </Text>
              </Flex>
              <Heading size="sm" mb={1.5} color="gray.900">
                {item.title}
              </Heading>
              <Text fontSize="xs" color="gray.600" lineHeight="1.6">
                {item.desc}
              </Text>
            </Box>
          ))}
        </SimpleGrid>
      </Box>
    </Stack>
  );
}
