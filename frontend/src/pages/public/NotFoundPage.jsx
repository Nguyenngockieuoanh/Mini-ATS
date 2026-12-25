import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Flex, Heading, Stack, Text } from '@chakra-ui/react';
import { ArrowLeft, Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <Box py={{ base: 14, md: 20 }} textAlign="center">
      <Stack spacing={4} maxW="md" mx="auto" align="center">
        <Flex
          w="72px"
          h="72px"
          borderRadius="2xl"
          bg="blue.50"
          color="blue.600"
          align="center"
          justify="center"
        >
          <Compass size={36} />
        </Flex>
        <Heading fontSize="5xl" fontWeight="700" color="gray.900" lineHeight="1">
          404
        </Heading>
        <Heading size="md" color="gray.700">
          Không tìm thấy trang bạn yêu cầu
        </Heading>
        <Text fontSize="sm" color="gray.500">
          Đường dẫn có thể đã thay đổi hoặc không còn tồn tại trên hệ thống Mini ATS.
        </Text>
        <Button as={RouterLink} to="/" colorScheme="blue" leftIcon={<ArrowLeft size={16} />} mt={2}>
          Về trang việc làm
        </Button>
      </Stack>
    </Box>
  );
}
