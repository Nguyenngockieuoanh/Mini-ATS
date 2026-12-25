import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Box,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  Button,
  Code,
  Divider,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  Grid,
  GridItem,
  Heading,
  HStack,
  Icon,
  IconButton,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  Textarea,
  useDisclosure,
  useToast
} from '@chakra-ui/react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Copy,
  FileText,
  MapPin,
  Send,
  UploadCloud,
  Users,
  Wallet,
  X
} from 'lucide-react';
import apiClient from '../../api/client';
import {
  daysUntil,
  formatDate,
  formatFileSize,
  isDeadlinePassed
} from '../../constants/stages';
import { getStoredToken, getStoredUser, isHrUser } from '../../utils/auth';

const MAX_CV_SIZE = 5 * 1024 * 1024;

export default function JobDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const fileInputRef = useRef(null);
  const { isOpen, onOpen, onClose } = useDisclosure();

  const storedToken = getStoredToken();
  const storedUser = getStoredUser();
  const isCandidateLoggedIn = Boolean(storedToken && storedUser && !isHrUser(storedUser));

  const [job, setJob] = useState(null);
  const [relatedJobs, setRelatedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [fullName, setFullName] = useState(isCandidateLoggedIn ? storedUser?.fullName || '' : '');
  const [email, setEmail] = useState(isCandidateLoggedIn ? storedUser?.email || '' : '');
  const [phone, setPhone] = useState(isCandidateLoggedIn ? storedUser?.phone || '' : '');
  const [note, setNote] = useState('');
  const [cvFile, setCvFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedResult, setSubmittedResult] = useState(null);

  useEffect(() => {
    setLoading(true);
    setErrorMsg('');
    setRelatedJobs([]);
    apiClient
      .get(`/jobs/${id}`)
      .then((res) => {
        setJob(res.data);
        apiClient
          .get('/jobs', { params: { department: res.data.department } })
          .then(({ data }) => {
            setRelatedJobs(data.filter((item) => item._id !== res.data._id).slice(0, 3));
          })
          .catch(() => {});
      })
      .catch(() => setErrorMsg('Không tìm thấy tin tuyển dụng'))
      .finally(() => setLoading(false));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  function validateAndSetFile(file) {
    setSubmitError('');
    if (!file) {
      setCvFile(null);
      return;
    }

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setSubmitError('Chỉ chấp nhận file CV định dạng PDF (.pdf)');
      setCvFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (file.size > MAX_CV_SIZE) {
      setSubmitError('Dung lượng file CV tối đa là 5MB');
      setCvFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setCvFile(file);
  }

  function handleFileChange(e) {
    validateAndSetFile(e.target.files?.[0] || null);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] || null;
    validateAndSetFile(file);
  }

  function clearFile() {
    setCvFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');

    if (!cvFile) {
      setSubmitError('Vui lòng chọn hoặc kéo thả file CV định dạng PDF');
      return;
    }

    const formData = new FormData();
    formData.append('jobId', job._id);
    formData.append('fullName', fullName.trim());
    formData.append('email', email.trim());
    formData.append('phone', phone.trim());
    formData.append('note', note.trim());
    formData.append('cv', cvFile);

    setSubmitting(true);
    try {
      const { data } = await apiClient.post('/applications', formData);
      setSubmittedResult(data);
      onOpen();
      if (!isCandidateLoggedIn) {
        setFullName('');
        setEmail('');
        setPhone('');
      }
      setNote('');
      clearFile();
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Nộp hồ sơ thất bại, vui lòng thử lại');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyCode() {
    if (!submittedResult?.trackingCode) return;
    try {
      await navigator.clipboard.writeText(submittedResult.trackingCode);
      toast({
        title: 'Đã sao chép mã tra cứu',
        status: 'success',
        duration: 2000,
        isClosable: true
      });
    } catch {
      toast({
        title: 'Không thể sao chép tự động, vui lòng bôi đen mã để sao chép',
        status: 'warning',
        duration: 2500
      });
    }
  }

  if (loading) {
    return (
      <Box textAlign="center" py={20}>
        <Spinner size="xl" color="blue.500" thickness="3px" />
        <Text mt={3} color="gray.500" fontSize="sm">
          Đang tải thông tin vị trí...
        </Text>
      </Box>
    );
  }

  if (!job) {
    return (
      <Stack spacing={4} maxW="xl" mx="auto" py={10}>
        <Alert status="error" borderRadius="xl">
          <AlertIcon />
          <AlertDescription>{errorMsg || 'Tin tuyển dụng không tồn tại'}</AlertDescription>
        </Alert>
        <Button as={RouterLink} to="/" leftIcon={<ArrowLeft size={16} />} alignSelf="flex-start">
          Quay lại danh sách việc làm
        </Button>
      </Stack>
    );
  }

  const deadlineExpired = isDeadlinePassed(job.deadline);
  const canApply = job.status === 'open' && !deadlineExpired;
  const daysLeft = daysUntil(job.deadline);

  const trackLink = submittedResult
    ? `/track?code=${encodeURIComponent(submittedResult.trackingCode)}&email=${encodeURIComponent(
        submittedResult.candidate?.email || ''
      )}`
    : '/track';

  return (
    <Stack spacing={6}>
      {/* Breadcrumb */}
      <Flex justify="space-between" align="center" wrap="wrap" gap={2}>
        <Breadcrumb fontSize="sm" color="gray.500">
          <BreadcrumbItem>
            <BreadcrumbLink as={RouterLink} to="/">
              Việc làm
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <BreadcrumbLink as={RouterLink} to="/">
              {job.department}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem isCurrentPage>
            <BreadcrumbLink color="gray.800" fontWeight="600">
              {job.title}
            </BreadcrumbLink>
          </BreadcrumbItem>
        </Breadcrumb>

        <Button
          as={RouterLink}
          to="/"
          size="sm"
          variant="ghost"
          leftIcon={<ArrowLeft size={15} />}
          color="gray.600"
        >
          Tất cả vị trí
        </Button>
      </Flex>

      {/* Main 2-column layout */}
      <Grid templateColumns={{ base: '1fr', lg: '1.25fr 0.95fr' }} gap={6} alignItems="start">
        {/* Left: Job Information */}
        <GridItem>
          <Stack spacing={5}>
            <Box bg="white" p={{ base: 6, md: 7 }} borderRadius="2xl" border="1px solid" borderColor="gray.200">
              <HStack spacing={2} mb={3} wrap="wrap">
                <Badge colorScheme="blue" px={2.5} py={0.5} borderRadius="full" textTransform="none">
                  {job.department}
                </Badge>
                <Badge colorScheme="purple" px={2.5} py={0.5} borderRadius="full" textTransform="none">
                  {job.level}
                </Badge>
                <Badge colorScheme="gray" px={2.5} py={0.5} borderRadius="full" textTransform="none">
                  {job.employmentType}
                </Badge>
                <Badge
                  colorScheme={canApply ? 'green' : 'red'}
                  px={2.5}
                  py={0.5}
                  borderRadius="full"
                  textTransform="none"
                >
                  {canApply ? 'Đang tuyển' : deadlineExpired ? 'Đã hết hạn' : 'Đã đóng'}
                </Badge>
              </HStack>

              <Heading size="xl" color="gray.900" mb={4} lineHeight="1.25">
                {job.title}
              </Heading>

              <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3} p={4} bg="gray.50" borderRadius="xl">
                <HStack spacing={3}>
                  <Flex w="36px" h="36px" borderRadius="lg" bg="green.100" color="green.700" align="center" justify="center">
                    <Wallet size={17} />
                  </Flex>
                  <Box>
                    <Text fontSize="xs" color="gray.500">
                      Mức lương
                    </Text>
                    <Text fontSize="sm" fontWeight="700" color="green.700">
                      {job.salaryRange || 'Thỏa thuận'}
                    </Text>
                  </Box>
                </HStack>

                <HStack spacing={3}>
                  <Flex w="36px" h="36px" borderRadius="lg" bg="blue.100" color="blue.700" align="center" justify="center">
                    <MapPin size={17} />
                  </Flex>
                  <Box>
                    <Text fontSize="xs" color="gray.500">
                      Địa điểm làm việc
                    </Text>
                    <Text fontSize="sm" fontWeight="600" color="gray.800">
                      {job.location || 'TP. Hồ Chí Minh'}
                    </Text>
                  </Box>
                </HStack>

                <HStack spacing={3}>
                  <Flex w="36px" h="36px" borderRadius="lg" bg="purple.100" color="purple.700" align="center" justify="center">
                    <Users size={17} />
                  </Flex>
                  <Box>
                    <Text fontSize="xs" color="gray.500">
                      Số lượng tuyển
                    </Text>
                    <Text fontSize="sm" fontWeight="600" color="gray.800">
                      {job.vacancies || 1} nhân sự
                    </Text>
                  </Box>
                </HStack>

                <HStack spacing={3}>
                  <Flex w="36px" h="36px" borderRadius="lg" bg="orange.100" color="orange.700" align="center" justify="center">
                    <Calendar size={17} />
                  </Flex>
                  <Box>
                    <Text fontSize="xs" color="gray.500">
                      Hạn nộp hồ sơ
                    </Text>
                    <Text fontSize="sm" fontWeight="600" color="gray.800">
                      {job.deadline ? (
                        <>
                          {formatDate(job.deadline)}{' '}
                          {daysLeft !== null && daysLeft >= 0 && daysLeft <= 7 && (
                            <Badge colorScheme="orange" ml={1} fontSize="2xs">
                              Sắp hết hạn
                            </Badge>
                          )}
                        </>
                      ) : (
                        'Không giới hạn'
                      )}
                    </Text>
                  </Box>
                </HStack>
              </SimpleGrid>

              <Divider my={6} />

              <Stack spacing={6}>
                <Box>
                  <HStack spacing={2} mb={2.5}>
                    <Icon as={Briefcase} color="blue.600" boxSize={4.5} />
                    <Heading size="md" color="gray.900">
                      Mô tả công việc
                    </Heading>
                  </HStack>
                  <Text whiteSpace="pre-line" color="gray.700" lineHeight="1.8" fontSize="sm">
                    {job.description}
                  </Text>
                </Box>

                <Box>
                  <HStack spacing={2} mb={2.5}>
                    <Icon as={CheckCircle2} color="green.600" boxSize={4.5} />
                    <Heading size="md" color="gray.900">
                      Yêu cầu ứng viên
                    </Heading>
                  </HStack>
                  <Text whiteSpace="pre-line" color="gray.700" lineHeight="1.8" fontSize="sm">
                    {job.requirements}
                  </Text>
                </Box>

                <Box>
                  <HStack spacing={2} mb={2.5}>
                    <Icon as={Building2} color="purple.600" boxSize={4.5} />
                    <Heading size="md" color="gray.900">
                      Quyền lợi &amp; Môi trường làm việc
                    </Heading>
                  </HStack>
                  <Stack spacing={1.5} fontSize="sm" color="gray.700">
                    <Text>• Lương thưởng cạnh tranh, xét tăng lương định kỳ theo hiệu quả công việc.</Text>
                    <Text>• Bảo hiểm đầy đủ theo luật lao động, nghỉ phép năm và team building định kỳ.</Text>
                    <Text>• Quy trình onboarding rõ ràng, mentor đồng hành và hỗ trợ thiết bị làm việc.</Text>
                  </Stack>
                </Box>
              </Stack>
            </Box>
          </Stack>
        </GridItem>

        {/* Right: Sticky Application Form */}
        <GridItem position={{ lg: 'sticky' }} top={{ lg: '88px' }}>
          <Box
            bg="white"
            p={{ base: 5, md: 6 }}
            borderRadius="2xl"
            border="1px solid"
            borderColor="gray.200"
            shadow="sm"
          >
            <Heading size="md" mb={1} color="gray.900">
              Ứng tuyển vị trí này
            </Heading>
            <Text fontSize="xs" color="gray.500" mb={4}>
              Hoàn tất biểu mẫu và đính kèm CV PDF để nhận mã tra cứu hồ sơ ngay lập tức.
            </Text>

            {!canApply ? (
              <Alert status="warning" borderRadius="xl" fontSize="sm">
                <AlertIcon />
                <AlertDescription>
                  {deadlineExpired
                    ? 'Tin tuyển dụng này đã hết hạn nhận hồ sơ.'
                    : 'Tin tuyển dụng này đã đóng, hiện không còn tiếp nhận hồ sơ mới.'}
                </AlertDescription>
              </Alert>
            ) : (
              <>
                {isCandidateLoggedIn && (
                  <Alert status="info" borderRadius="xl" mb={4} py={2.5} fontSize="xs">
                    <AlertIcon boxSize={4} />
                    <AlertDescription>
                      Đã tự động điền thông tin từ tài khoản <strong>{storedUser?.fullName}</strong>.
                    </AlertDescription>
                  </Alert>
                )}

                {submitError && (
                  <Alert status="error" borderRadius="xl" mb={4} fontSize="sm">
                    <AlertIcon />
                    <AlertDescription>{submitError}</AlertDescription>
                  </Alert>
                )}

                <form onSubmit={handleSubmit}>
                  <Stack spacing={3.5}>
                    <FormControl isRequired>
                      <FormLabel fontSize="sm" mb={1}>
                        Họ và tên
                      </FormLabel>
                      <Input
                        placeholder="Nguyễn Văn An"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </FormControl>

                    <FormControl isRequired>
                      <FormLabel fontSize="sm" mb={1}>
                        Email nhận thông báo
                      </FormLabel>
                      <Input
                        type="email"
                        placeholder="an.nguyen@gmail.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </FormControl>

                    <FormControl isRequired>
                      <FormLabel fontSize="sm" mb={1}>
                        Số điện thoại
                      </FormLabel>
                      <Input
                        placeholder="0901234567"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </FormControl>

                    <FormControl isRequired>
                      <FormLabel fontSize="sm" mb={1}>
                        File CV (chỉ nhận .PDF, tối đa 5MB)
                      </FormLabel>
                      <Input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={handleFileChange}
                        display="none"
                      />

                      {cvFile ? (
                        <Flex
                          align="center"
                          justify="space-between"
                          p={3}
                          bg="blue.50"
                          border="1px solid"
                          borderColor="blue.200"
                          borderRadius="xl"
                          gap={3}
                        >
                          <HStack spacing={2.5} minW={0}>
                            <Flex
                              w="36px"
                              h="36px"
                              borderRadius="lg"
                              bg="blue.600"
                              color="white"
                              align="center"
                              justify="center"
                              flexShrink={0}
                            >
                              <FileText size={18} />
                            </Flex>
                            <Box minW={0}>
                              <Text fontSize="sm" fontWeight="600" color="gray.800" isTruncated>
                                {cvFile.name}
                              </Text>
                              <Text fontSize="xs" color="gray.500">
                                {formatFileSize(cvFile.size)} • PDF hợp lệ
                              </Text>
                            </Box>
                          </HStack>
                          <IconButton
                            aria-label="Xóa file"
                            icon={<X size={16} />}
                            size="xs"
                            variant="ghost"
                            colorScheme="red"
                            onClick={clearFile}
                          />
                        </Flex>
                      ) : (
                        <Box
                          className="ats-dropzone"
                          border="2px dashed"
                          borderColor={isDragging ? 'blue.500' : 'gray.300'}
                          bg={isDragging ? 'blue.50' : 'gray.50'}
                          borderRadius="xl"
                          p={5}
                          textAlign="center"
                          cursor="pointer"
                          onClick={() => fileInputRef.current?.click()}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setIsDragging(true);
                          }}
                          onDragLeave={() => setIsDragging(false)}
                          onDrop={handleDrop}
                        >
                          <Flex
                            w="42px"
                            h="42px"
                            mx="auto"
                            mb={2}
                            borderRadius="full"
                            bg="blue.100"
                            color="blue.600"
                            align="center"
                            justify="center"
                          >
                            <UploadCloud size={20} />
                          </Flex>
                          <Text fontSize="sm" fontWeight="600" color="gray.700">
                            Nhấn để chọn file hoặc kéo thả vào đây
                          </Text>
                          <Text fontSize="xs" color="gray.500" mt={0.5}>
                            Hỗ trợ định dạng PDF • Tối đa 5MB
                          </Text>
                        </Box>
                      )}
                      <FormHelperText fontSize="xs">
                        Hệ thống kiểm tra chữ ký file PDF thật để bảo vệ an toàn dữ liệu.
                      </FormHelperText>
                    </FormControl>

                    <FormControl>
                      <FormLabel fontSize="sm" mb={1}>
                        Thư giới thiệu ngắn (tùy chọn)
                      </FormLabel>
                      <Textarea
                        rows={3}
                        placeholder="Chia sẻ kinh nghiệm nổi bật hoặc thời gian có thể bắt đầu..."
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                      />
                    </FormControl>

                    <Button
                      type="submit"
                      size="lg"
                      w="full"
                      colorScheme="blue"
                      bg="blue.600"
                      _hover={{ bg: 'blue.700' }}
                      leftIcon={<Send size={15} strokeWidth={1.7} />}
                      isLoading={submitting}
                      loadingText="Đang gửi hồ sơ..."
                      mt={1}
                    >
                      Nộp hồ sơ ứng tuyển
                    </Button>
                  </Stack>
                </form>
              </>
            )}
          </Box>
        </GridItem>
      </Grid>

      {/* Related Jobs */}
      {relatedJobs.length > 0 && (
        <Box pt={4}>
          <Heading size="md" mb={4} color="gray.900">
            Vị trí khác cùng phòng ban {job.department}
          </Heading>
          <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
            {relatedJobs.map((item) => (
              <Box
                key={item._id}
                className="ats-job-card"
                bg="white"
                p={5}
                borderRadius="2xl"
                border="1px solid"
                borderColor="gray.200"
              >
                <Badge colorScheme="purple" fontSize="xs" mb={2} borderRadius="full">
                  {item.level}
                </Badge>
                <Heading size="sm" mb={1.5} color="gray.900">
                  {item.title}
                </Heading>
                <Text fontSize="xs" color="green.700" fontWeight="700" mb={3}>
                  {item.salaryRange} • {item.location || 'TP. Hồ Chí Minh'}
                </Text>
                <Button
                  as={RouterLink}
                  to={`/jobs/${item._id}`}
                  size="sm"
                  variant="outline"
                  colorScheme="blue"
                  rightIcon={<ArrowRight size={14} />}
                >
                  Xem chi tiết
                </Button>
              </Box>
            ))}
          </SimpleGrid>
        </Box>
      )}

      {/* Success Modal */}
      <Modal isOpen={isOpen} onClose={onClose} isCentered size="md">
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent borderRadius="2xl" overflow="hidden">
          <Box bg="linear-gradient(135deg, #16a34a 0%, #059669 100%)" py={6} px={6} textAlign="center" color="white">
            <Flex
              w="54px"
              h="54px"
              mx="auto"
              mb={3}
              borderRadius="full"
              bg="whiteAlpha.250"
              align="center"
              justify="center"
            >
              <CheckCircle2 size={30} />
            </Flex>
            <ModalHeader p={0} color="white" fontSize="xl">
              Nộp hồ sơ thành công!
            </ModalHeader>
            <Text fontSize="sm" color="whiteAlpha.900" mt={1}>
              Chúng tôi đã tiếp nhận hồ sơ ứng tuyển của bạn
            </Text>
          </Box>
          <ModalCloseButton color="white" />
          <ModalBody pt={5} pb={3}>
            <Stack spacing={3.5}>
              <Text fontSize="sm" color="gray.700">
                Cảm ơn <strong>{submittedResult?.candidate?.fullName}</strong> đã ứng tuyển vị trí{' '}
                <strong>{submittedResult?.jobTitle || job.title}</strong>. Lưu lại mã tra cứu bên
                dưới cùng email <strong>{submittedResult?.candidate?.email}</strong>:
              </Text>
              <Flex
                bg="blue.50"
                p={3.5}
                borderRadius="xl"
                border="1px solid"
                borderColor="blue.200"
                justify="space-between"
                align="center"
              >
                <Code fontSize="xl" fontWeight="700" color="blue.700" bg="transparent">
                  {submittedResult?.trackingCode}
                </Code>
                <Button
                  size="sm"
                  colorScheme="blue"
                  leftIcon={<Copy size={14} />}
                  onClick={handleCopyCode}
                >
                  Sao chép
                </Button>
              </Flex>
              {submittedResult?.emailStatus === 'sent' && (
                <Alert status="success" borderRadius="lg" py={2} fontSize="xs">
                  <AlertIcon boxSize={4} />
                  <AlertDescription>
                    Hệ thống đã gửi email xác nhận kèm mã tra cứu tới hộp thư của bạn.
                  </AlertDescription>
                </Alert>
              )}
            </Stack>
          </ModalBody>
          <ModalFooter gap={2} flexWrap="wrap">
            <Button variant="ghost" onClick={onClose}>
              Đóng
            </Button>
            {isCandidateLoggedIn && (
              <Button as={RouterLink} to="/my-applications" variant="outline" colorScheme="blue" onClick={onClose}>
                Hồ sơ của tôi
              </Button>
            )}
            <Button
              as={RouterLink}
              to={trackLink}
              colorScheme="blue"
              rightIcon={<ArrowRight size={15} />}
              onClick={onClose}
            >
              Tra cứu ngay
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Stack>
  );
}
