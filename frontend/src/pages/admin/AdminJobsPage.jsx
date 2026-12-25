import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  AutoComplete,
  Badge,
  Button,
  Card,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
  message
} from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  ExportOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined
} from '@ant-design/icons';
import apiClient from '../../api/client';
import {
  DEFAULT_DEPARTMENTS,
  EMPLOYMENT_TYPE_OPTIONS,
  formatDate,
  isDeadlinePassed,
  LEVEL_OPTIONS
} from '../../constants/stages';

const { Text } = Typography;

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [keyword, setKeyword] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  async function fetchJobs(overrides = {}) {
    setLoading(true);
    try {
      const params = {
        status: overrides.status ?? statusTab,
        department: overrides.department ?? departmentFilter,
        q: overrides.q ?? keyword
      };
      const { data } = await apiClient.get('/jobs/admin/all', { params });
      setJobs(data);
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể tải danh sách tin tuyển dụng');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchJobs({ status: 'all', department: 'all', q: '' });
  }, []);

  function openCreateModal() {
    setEditingJob(null);
    form.resetFields();
    form.setFieldsValue({
      level: 'Junior',
      employmentType: 'Full-time',
      salaryRange: 'Thỏa thuận',
      location: 'TP. Hồ Chí Minh',
      vacancies: 1
    });
    setModalOpen(true);
  }

  function openEditModal(job) {
    setEditingJob(job);
    form.setFieldsValue({
      ...job,
      vacancies: job.vacancies || 1,
      location: job.location || 'TP. Hồ Chí Minh',
      deadline: job.deadline ? dayjs(job.deadline) : null
    });
    setModalOpen(true);
  }

  async function handleSubmit(values) {
    setSaving(true);
    const payload = {
      ...values,
      deadline: values.deadline ? values.deadline.toISOString() : null
    };
    try {
      if (editingJob) {
        await apiClient.patch(`/jobs/${editingJob._id}`, payload);
        message.success('Cập nhật tin tuyển dụng thành công');
      } else {
        await apiClient.post('/jobs', payload);
        message.success('Đăng tin tuyển dụng thành công');
      }
      setModalOpen(false);
      fetchJobs();
    } catch (err) {
      message.error(err.response?.data?.message || 'Thao tác thất bại');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(job) {
    try {
      const nextStatus = job.status === 'open' ? 'closed' : 'open';
      await apiClient.patch(`/jobs/${job._id}`, { status: nextStatus });
      message.success(nextStatus === 'open' ? 'Đã mở lại tin tuyển dụng' : 'Đã đóng tin tuyển dụng');
      fetchJobs();
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể cập nhật trạng thái');
    }
  }

  async function handleDelete(id) {
    try {
      await apiClient.delete(`/jobs/${id}`);
      message.success('Đã xóa tin tuyển dụng');
      fetchJobs();
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể xóa tin tuyển dụng');
    }
  }

  return (
    <Card
      style={{ borderRadius: 14, borderColor: '#e2e8f0' }}
      title={`Danh sách tin tuyển dụng (${jobs.length})`}
      extra={
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => fetchJobs()}>
            Làm mới
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
            Đăng tin mới
          </Button>
        </Space>
      }
    >
      <Tabs
        activeKey={statusTab}
        onChange={(next) => {
          setStatusTab(next);
          fetchJobs({ status: next });
        }}
        items={[
          { key: 'all', label: 'Tất cả tin' },
          { key: 'open', label: 'Đang mở' },
          { key: 'closed', label: 'Đã đóng' }
        ]}
      />

      <Space wrap style={{ marginBottom: 16 }}>
        <Input
          allowClear
          style={{ width: 280 }}
          placeholder="Tìm theo tên vị trí, phòng ban, địa điểm..."
          prefix={<SearchOutlined />}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onPressEnter={() => fetchJobs({ q: keyword })}
        />
        <Select
          style={{ width: 200 }}
          value={departmentFilter}
          onChange={(next) => {
            setDepartmentFilter(next);
            fetchJobs({ department: next });
          }}
          options={[
            { value: 'all', label: 'Tất cả phòng ban' },
            ...DEFAULT_DEPARTMENTS.map((d) => ({ value: d, label: d }))
          ]}
        />
        <Button type="primary" ghost onClick={() => fetchJobs({ q: keyword })}>
          Lọc
        </Button>
      </Space>

      <Table
        rowKey="_id"
        loading={loading}
        dataSource={jobs}
        scroll={{ x: 980 }}
        pagination={{ pageSize: 10, showSizeChanger: false }}
        columns={[
          {
            title: 'Vị trí tuyển dụng',
            dataIndex: 'title',
            render: (title, record) => (
              <div>
                <div style={{ fontWeight: 600, color: '#0f172a' }}>{title}</div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {record.location || 'TP. Hồ Chí Minh'} • {record.employmentType} • Tuyển{' '}
                  {record.vacancies || 1}
                </Text>
              </div>
            )
          },
          {
            title: 'Phòng ban',
            dataIndex: 'department',
            render: (dept) => <Tag color="blue">{dept}</Tag>
          },
          {
            title: 'Cấp bậc',
            dataIndex: 'level',
            render: (level) => <Tag color="purple">{level}</Tag>
          },
          {
            title: 'Mức lương',
            dataIndex: 'salaryRange',
            render: (salary) => <Text style={{ fontWeight: 600, color: '#15803d' }}>{salary}</Text>
          },
          {
            title: 'Hạn nộp',
            dataIndex: 'deadline',
            render: (deadline) => {
              if (!deadline) return <Text type="secondary">—</Text>;
              const expired = isDeadlinePassed(deadline);
              return (
                <Space size={4}>
                  <span>{formatDate(deadline)}</span>
                  {expired && <Tag color="red" style={{ fontSize: 10 }}>Hết hạn</Tag>}
                </Space>
              );
            }
          },
          {
            title: 'Hồ sơ',
            dataIndex: 'applicationCount',
            align: 'center',
            render: (count = 0, record) => (
              <Link to={`/admin/applications?jobId=${record._id}`}>
                <Badge
                  count={count}
                  showZero
                  color={count > 0 ? '#2563eb' : '#cbd5e1'}
                  style={{ fontWeight: 600 }}
                />
              </Link>
            )
          },
          {
            title: 'Trạng thái',
            dataIndex: 'status',
            render: (status) => (
              <Tag color={status === 'open' ? 'green' : 'default'} style={{ borderRadius: 999 }}>
                {status === 'open' ? 'Đang mở' : 'Đã đóng'}
              </Tag>
            )
          },
          {
            title: 'Thao tác',
            width: 210,
            render: (_, record) => (
              <Space size={6}>
                <Tooltip title="Xem trang ứng tuyển">
                  <Button
                    size="small"
                    icon={<ExportOutlined />}
                    href={`/jobs/${record._id}`}
                    target="_blank"
                    rel="noreferrer"
                  />
                </Tooltip>
                <Tooltip title="Chỉnh sửa">
                  <Button size="small" icon={<EditOutlined />} onClick={() => openEditModal(record)} />
                </Tooltip>
                <Button size="small" onClick={() => handleToggleStatus(record)}>
                  {record.status === 'open' ? 'Đóng' : 'Mở lại'}
                </Button>
                <Popconfirm
                  title="Xóa tin tuyển dụng này?"
                  description="Chỉ xóa được tin chưa có hồ sơ ứng tuyển."
                  onConfirm={() => handleDelete(record._id)}
                  okText="Xóa"
                  cancelText="Hủy"
                >
                  <Tooltip title="Xóa tin">
                    <Button size="small" danger icon={<DeleteOutlined />} />
                  </Tooltip>
                </Popconfirm>
              </Space>
            )
          }
        ]}
      />

      <Modal
        title={editingJob ? 'Chỉnh sửa tin tuyển dụng' : 'Đăng tin tuyển dụng mới'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={saving}
        okText="Lưu tin tuyển dụng"
        cancelText="Hủy"
        width={680}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ marginTop: 12 }}>
          <Form.Item name="title" label="Tên vị trí" rules={[{ required: true, message: 'Bắt buộc' }]}>
            <Input placeholder="Ví dụ: Backend Node.js Developer" />
          </Form.Item>

          <Space style={{ display: 'flex' }} size="middle" align="start">
            <Form.Item
              name="department"
              label="Phòng ban"
              style={{ flex: 1 }}
              rules={[{ required: true, message: 'Bắt buộc' }]}
            >
              <AutoComplete
                options={DEFAULT_DEPARTMENTS.map((d) => ({ value: d }))}
                placeholder="Chọn hoặc nhập phòng ban"
                filterOption={(input, option) =>
                  option?.value.toLowerCase().includes(input.toLowerCase())
                }
              />
            </Form.Item>
            <Form.Item name="location" label="Địa điểm làm việc" style={{ flex: 1 }}>
              <Input placeholder="TP. Hồ Chí Minh (Hybrid)" />
            </Form.Item>
          </Space>

          <Space style={{ display: 'flex' }} size="middle" align="start">
            <Form.Item name="level" label="Cấp bậc" style={{ flex: 1 }}>
              <Select options={LEVEL_OPTIONS.map((v) => ({ value: v, label: v }))} />
            </Form.Item>
            <Form.Item name="employmentType" label="Hình thức" style={{ flex: 1 }}>
              <Select options={EMPLOYMENT_TYPE_OPTIONS.map((v) => ({ value: v, label: v }))} />
            </Form.Item>
            <Form.Item name="vacancies" label="Số lượng" style={{ width: 120 }}>
              <InputNumber min={1} max={100} style={{ width: '100%' }} />
            </Form.Item>
          </Space>

          <Space style={{ display: 'flex' }} size="middle" align="start">
            <Form.Item name="salaryRange" label="Mức lương" style={{ flex: 1 }}>
              <Input placeholder="12 - 18 triệu / Thỏa thuận" />
            </Form.Item>
            <Form.Item name="deadline" label="Hạn nộp hồ sơ" style={{ flex: 1 }}>
              <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} placeholder="Chọn ngày hết hạn" />
            </Form.Item>
          </Space>

          <Form.Item name="description" label="Mô tả công việc" rules={[{ required: true, message: 'Bắt buộc' }]}>
            <Input.TextArea rows={4} placeholder="Mô tả trách nhiệm chính, dự án và đội ngũ..." />
          </Form.Item>
          <Form.Item name="requirements" label="Yêu cầu ứng viên" rules={[{ required: true, message: 'Bắt buộc' }]}>
            <Input.TextArea rows={4} placeholder="Kỹ năng, kinh nghiệm và tố chất cần có..." />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
