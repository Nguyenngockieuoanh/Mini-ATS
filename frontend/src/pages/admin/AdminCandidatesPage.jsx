import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Drawer,
  Empty,
  Form,
  Input,
  List,
  Popconfirm,
  Row,
  Space,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
  message
} from 'antd';
import {
  CheckCircleOutlined,
  DeleteOutlined,
  EyeOutlined,
  FileTextOutlined,
  KeyOutlined,
  LockOutlined,
  ReloadOutlined,
  SearchOutlined,
  UnlockOutlined,
  UserOutlined
} from '@ant-design/icons';
import apiClient from '../../api/client';
import { formatDateTime, getInitials, STAGE_META } from '../../constants/stages';

const { Text } = Typography;

export default function AdminCandidatesPage() {
  const [candidates, setCandidates] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, locked: 0, withApplications: 0 });
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState('all');
  const [keyword, setKeyword] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [linkedApps, setLinkedApps] = useState([]);

  const [savingInfo, setSavingInfo] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [infoForm] = Form.useForm();
  const [passwordForm] = Form.useForm();

  async function fetchCandidates(overrides = {}) {
    setLoading(true);
    try {
      const params = {
        status: overrides.status ?? statusTab,
        q: overrides.q ?? keyword
      };
      const { data } = await apiClient.get('/users/candidates', { params });
      setCandidates(data.items || []);
      setStats(data.stats || { total: 0, active: 0, locked: 0, withApplications: 0 });
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể tải danh sách tài khoản ứng viên');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCandidates({ status: 'all', q: '' });
  }, []);

  async function openDetail(record) {
    setDrawerOpen(true);
    setDetailLoading(true);
    setSelectedCandidate(record);
    passwordForm.resetFields();
    try {
      const { data } = await apiClient.get(`/users/candidates/${record._id}`);
      setSelectedCandidate(data.candidate);
      setLinkedApps(data.applications || []);
      infoForm.setFieldsValue({
        fullName: data.candidate.fullName,
        phone: data.candidate.phone || '',
        note: data.candidate.note || ''
      });
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể tải chi tiết tài khoản');
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleSaveInfo(values) {
    if (!selectedCandidate) return;
    setSavingInfo(true);
    try {
      const { data } = await apiClient.patch(`/users/candidates/${selectedCandidate._id}`, {
        fullName: values.fullName.trim(),
        phone: (values.phone || '').trim(),
        note: (values.note || '').trim()
      });
      setSelectedCandidate((prev) => ({ ...prev, ...data }));
      message.success('Đã cập nhật thông tin tài khoản');
      fetchCandidates();
    } catch (err) {
      message.error(err.response?.data?.message || 'Cập nhật thất bại');
    } finally {
      setSavingInfo(false);
    }
  }

  async function handleToggleStatus(record) {
    const nextActive = record.isActive === false;
    try {
      const { data } = await apiClient.patch(`/users/candidates/${record._id}/status`, {
        isActive: nextActive
      });
      message.success(nextActive ? 'Đã mở khóa tài khoản' : 'Đã tạm khóa tài khoản');
      if (selectedCandidate?._id === record._id) {
        setSelectedCandidate((prev) => ({ ...prev, ...data }));
      }
      fetchCandidates();
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể cập nhật trạng thái tài khoản');
    }
  }

  async function handleResetPassword(values) {
    if (!selectedCandidate) return;
    setResettingPassword(true);
    try {
      await apiClient.post(`/users/candidates/${selectedCandidate._id}/reset-password`, {
        newPassword: values.newPassword
      });
      message.success('Đã đặt lại mật khẩu thành công');
      passwordForm.resetFields();
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể đặt lại mật khẩu');
    } finally {
      setResettingPassword(false);
    }
  }

  async function handleDelete(id) {
    try {
      await apiClient.delete(`/users/candidates/${id}`);
      message.success('Đã xóa tài khoản ứng viên');
      if (selectedCandidate?._id === id) {
        setDrawerOpen(false);
        setSelectedCandidate(null);
      }
      fetchCandidates();
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể xóa tài khoản');
    }
  }

  const miniStats = [
    { label: 'Tổng tài khoản', value: stats.total, color: '#2563eb', bg: '#eff6ff', icon: <UserOutlined /> },
    { label: 'Đang hoạt động', value: stats.active, color: '#16a34a', bg: '#f0fdf4', icon: <CheckCircleOutlined /> },
    { label: 'Đã tạm khóa', value: stats.locked, color: '#dc2626', bg: '#fef2f2', icon: <LockOutlined /> },
    { label: 'Đã nộp hồ sơ', value: stats.withApplications, color: '#7c3aed', bg: '#f5f3ff', icon: <FileTextOutlined /> }
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Row gutter={[16, 16]}>
        {miniStats.map((item) => (
          <Col xs={12} lg={6} key={item.label}>
            <Card
              style={{ borderRadius: 12, borderColor: '#e2e8f0' }}
              styles={{ body: { padding: '16px 20px' } }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>{item.label}</div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: '#0f172a', marginTop: 2 }}>
                    {item.value}
                  </div>
                </div>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: item.bg,
                    color: item.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 18
                  }}
                >
                  {item.icon}
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Card
        style={{ borderRadius: 14, borderColor: '#e2e8f0' }}
        title={`Danh sách tài khoản ứng viên (${candidates.length})`}
        extra={
          <Button icon={<ReloadOutlined />} onClick={() => fetchCandidates()}>
            Làm mới
          </Button>
        }
      >
        <Tabs
          activeKey={statusTab}
          onChange={(next) => {
            setStatusTab(next);
            fetchCandidates({ status: next });
          }}
          items={[
            {
              key: 'all',
              label: (
                <Space size={6}>
                  <span>Tất cả</span>
                  <Badge count={stats.total} showZero color="#475569" overflowCount={999} />
                </Space>
              )
            },
            {
              key: 'active',
              label: (
                <Space size={6}>
                  <span>Đang hoạt động</span>
                  <Badge count={stats.active} showZero color="#16a34a" overflowCount={999} />
                </Space>
              )
            },
            {
              key: 'locked',
              label: (
                <Space size={6}>
                  <span>Đã tạm khóa</span>
                  <Badge count={stats.locked} showZero color="#dc2626" overflowCount={999} />
                </Space>
              )
            }
          ]}
        />

        <Space wrap style={{ marginBottom: 16 }}>
          <Input
            allowClear
            style={{ width: 300 }}
            placeholder="Tìm theo tên, email, số điện thoại..."
            prefix={<SearchOutlined />}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onPressEnter={() => fetchCandidates({ q: keyword })}
          />
          <Button type="primary" ghost onClick={() => fetchCandidates({ q: keyword })}>
            Tìm kiếm
          </Button>
        </Space>

        <Table
          rowKey="_id"
          loading={loading}
          dataSource={candidates}
          scroll={{ x: 900 }}
          pagination={{ pageSize: 10, showSizeChanger: false }}
          locale={{ emptyText: <Empty description="Chưa có tài khoản ứng viên phù hợp" /> }}
          columns={[
            {
              title: 'Ứng viên',
              render: (_, record) => (
                <Space size={10}>
                  <Avatar
                    size={36}
                    style={{
                      background: record.isActive === false ? '#fee2e2' : '#e0e7ff',
                      color: record.isActive === false ? '#b91c1c' : '#3730a3',
                      fontWeight: 600,
                      fontSize: 12
                    }}
                  >
                    {getInitials(record.fullName)}
                  </Avatar>
                  <div>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>{record.fullName}</div>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {record.email}
                    </Text>
                  </div>
                </Space>
              )
            },
            {
              title: 'Số điện thoại',
              dataIndex: 'phone',
              render: (phone) => phone || <Text type="secondary">—</Text>
            },
            {
              title: 'Hồ sơ đã nộp',
              dataIndex: 'applicationCount',
              align: 'center',
              render: (count = 0, record) => (
                <Tooltip title="Xem các hồ sơ liên kết">
                  <Badge
                    count={count}
                    showZero
                    color={count > 0 ? '#2563eb' : '#cbd5e1'}
                    style={{ cursor: 'pointer', fontWeight: 600 }}
                    onClick={() => openDetail(record)}
                  />
                </Tooltip>
              )
            },
            {
              title: 'Vòng gần nhất',
              dataIndex: 'latestStage',
              render: (stage) => {
                if (!stage) return <Text type="secondary">Chưa ứng tuyển</Text>;
                const meta = STAGE_META[stage] || STAGE_META.applied;
                return (
                  <Tag color={meta.antColor} style={{ borderRadius: 999 }}>
                    {meta.label}
                  </Tag>
                );
              }
            },
            {
              title: 'Trạng thái',
              dataIndex: 'isActive',
              render: (isActive) => (
                <Tag color={isActive === false ? 'error' : 'success'} style={{ borderRadius: 999 }}>
                  {isActive === false ? 'Đã khóa' : 'Hoạt động'}
                </Tag>
              )
            },
            {
              title: 'Đăng nhập gần nhất',
              dataIndex: 'lastLoginAt',
              render: (value) => (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {value ? formatDateTime(value) : 'Chưa ghi nhận'}
                </Text>
              )
            },
            {
              title: 'Thao tác',
              width: 190,
              render: (_, record) => (
                <Space size={6}>
                  <Tooltip title="Xem & chỉnh sửa">
                    <Button size="small" icon={<EyeOutlined />} onClick={() => openDetail(record)} />
                  </Tooltip>
                  <Popconfirm
                    title={
                      record.isActive === false
                        ? 'Mở khóa tài khoản ứng viên này?'
                        : 'Tạm khóa tài khoản ứng viên này?'
                    }
                    description={
                      record.isActive === false
                        ? 'Ứng viên sẽ có thể đăng nhập trở lại.'
                        : 'Ứng viên sẽ không thể đăng nhập hoặc truy cập hồ sơ.'
                    }
                    okText={record.isActive === false ? 'Mở khóa' : 'Khóa'}
                    cancelText="Hủy"
                    onConfirm={() => handleToggleStatus(record)}
                  >
                    <Tooltip title={record.isActive === false ? 'Mở khóa' : 'Tạm khóa'}>
                      <Button
                        size="small"
                        icon={record.isActive === false ? <UnlockOutlined /> : <LockOutlined />}
                      />
                    </Tooltip>
                  </Popconfirm>
                  <Popconfirm
                    title="Xóa tài khoản ứng viên này?"
                    description="Hồ sơ ứng tuyển đã nộp vẫn được giữ lại trong hệ thống."
                    okText="Xóa"
                    cancelText="Hủy"
                    onConfirm={() => handleDelete(record._id)}
                  >
                    <Tooltip title="Xóa tài khoản">
                      <Button size="small" danger icon={<DeleteOutlined />} />
                    </Tooltip>
                  </Popconfirm>
                </Space>
              )
            }
          ]}
        />
      </Card>

      <Drawer
        title={
          selectedCandidate ? (
            <Space size={12}>
              <Avatar
                size={38}
                style={{
                  background: selectedCandidate.isActive === false ? '#dc2626' : '#2563eb',
                  fontWeight: 600
                }}
              >
                {getInitials(selectedCandidate.fullName)}
              </Avatar>
              <div style={{ lineHeight: 1.25 }}>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{selectedCandidate.fullName}</div>
                <div style={{ fontSize: 12, color: '#64748b', fontWeight: 400 }}>
                  {selectedCandidate.email}
                </div>
              </div>
            </Space>
          ) : (
            'Chi tiết tài khoản ứng viên'
          )
        }
        width={580}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        loading={detailLoading}
        extra={
          selectedCandidate && (
            <Button
              size="small"
              danger={selectedCandidate.isActive !== false}
              icon={selectedCandidate.isActive === false ? <UnlockOutlined /> : <LockOutlined />}
              onClick={() => handleToggleStatus(selectedCandidate)}
            >
              {selectedCandidate.isActive === false ? 'Mở khóa' : 'Tạm khóa'}
            </Button>
          )
        }
      >
        {selectedCandidate && (
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="Email">{selectedCandidate.email}</Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Tag
                  color={selectedCandidate.isActive === false ? 'error' : 'success'}
                  style={{ borderRadius: 999 }}
                >
                  {selectedCandidate.isActive === false ? 'Đã tạm khóa' : 'Đang hoạt động'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Ngày đăng ký">
                {formatDateTime(selectedCandidate.createdAt)}
              </Descriptions.Item>
              <Descriptions.Item label="Đăng nhập gần nhất">
                {selectedCandidate.lastLoginAt ? formatDateTime(selectedCandidate.lastLoginAt) : 'Chưa ghi nhận'}
              </Descriptions.Item>
            </Descriptions>

            <Divider orientation="left" style={{ margin: '8px 0' }}>
              Thông tin &amp; Ghi chú nội bộ
            </Divider>
            <Form form={infoForm} layout="vertical" onFinish={handleSaveInfo}>
              <Row gutter={12}>
                <Col span={12}>
                  <Form.Item
                    name="fullName"
                    label="Họ và tên"
                    rules={[{ required: true, message: 'Bắt buộc' }]}
                  >
                    <Input />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="phone" label="Số điện thoại">
                    <Input />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item name="note" label="Ghi chú nội bộ (chỉ HR thấy)">
                <Input.TextArea rows={2} placeholder="Ghi chú về tài khoản ứng viên..." />
              </Form.Item>
              <Button type="primary" htmlType="submit" loading={savingInfo}>
                Lưu thông tin
              </Button>
            </Form>

            <Divider orientation="left" style={{ margin: '8px 0' }}>
              <Space size={6}>
                <KeyOutlined />
                <span>Đặt lại mật khẩu</span>
              </Space>
            </Divider>
            <Form form={passwordForm} layout="vertical" onFinish={handleResetPassword}>
              <Row gutter={12} align="bottom">
                <Col flex="auto">
                  <Form.Item
                    name="newPassword"
                    label="Mật khẩu mới"
                    style={{ marginBottom: 0 }}
                    rules={[
                      { required: true, message: 'Vui lòng nhập mật khẩu mới' },
                      { min: 6, message: 'Tối thiểu 6 ký tự' }
                    ]}
                  >
                    <Input.Password placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)" />
                  </Form.Item>
                </Col>
                <Col>
                  <Button htmlType="submit" loading={resettingPassword}>
                    Đặt lại
                  </Button>
                </Col>
              </Row>
            </Form>

            <Divider orientation="left" style={{ margin: '8px 0' }}>
              Hồ sơ đã ứng tuyển ({linkedApps.length})
            </Divider>
            {linkedApps.length === 0 ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Tài khoản này chưa nộp hồ sơ ứng tuyển nào"
              />
            ) : (
              <List
                size="small"
                bordered
                dataSource={linkedApps}
                renderItem={(app) => {
                  const meta = STAGE_META[app.currentStage] || STAGE_META.applied;
                  return (
                    <List.Item
                      actions={[
                        <Link key="view" to={`/admin/applications?id=${app._id}`}>
                          Mở hồ sơ
                        </Link>
                      ]}
                    >
                      <List.Item.Meta
                        title={
                          <Space size={8} wrap>
                            <Text strong style={{ fontSize: 13 }}>
                              {app.jobId?.title || 'Tin đã xóa'}
                            </Text>
                            <Tag color={meta.antColor} style={{ borderRadius: 999, margin: 0 }}>
                              {meta.label}
                            </Tag>
                          </Space>
                        }
                        description={
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {app.trackingCode} • Nộp ngày {formatDateTime(app.createdAt)}
                          </Text>
                        }
                      />
                    </List.Item>
                  );
                }}
              />
            )}
          </Space>
        )}
      </Drawer>
    </Space>
  );
}
