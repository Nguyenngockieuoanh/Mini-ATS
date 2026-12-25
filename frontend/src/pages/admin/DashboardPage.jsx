import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Avatar,
  Button,
  Card,
  Col,
  Empty,
  List,
  Progress,
  Row,
  Space,
  Table,
  Tag,
  Typography
} from 'antd';
import {
  ArrowRightOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  FileTextOutlined,
  MailOutlined,
  PlusOutlined,
  ProfileOutlined,
  TeamOutlined
} from '@ant-design/icons';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import apiClient from '../../api/client';
import { ALL_STAGES, formatDateTime, getInitials, STAGE_META } from '../../constants/stages';
import { getStoredUser } from '../../utils/auth';

const { Text, Title } = Typography;

function KpiCard({ title, value, suffix, subtitle, icon, color, bgSoft, loading }) {
  return (
    <Card
      loading={loading}
      style={{ borderRadius: 14, borderColor: '#e2e8f0', height: '100%' }}
      styles={{ body: { padding: '20px 22px' } }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <div>
          <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
            {title}
          </Text>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
              {value}
            </span>
            {suffix && (
              <span style={{ fontSize: 13, fontWeight: 600, color: '#64748b' }}>{suffix}</span>
            )}
          </div>
          {subtitle && (
            <div style={{ marginTop: 6, fontSize: 12, color: '#64748b' }}>{subtitle}</div>
          )}
        </div>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: bgSoft,
            color,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 20,
            flexShrink: 0
          }}
        >
          {icon}
        </div>
      </div>
    </Card>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiClient
      .get('/dashboard/summary')
      .then(({ data }) => setSummary(data))
      .finally(() => setLoading(false));
  }, []);

  const totalApplications = summary?.totalApplications || 0;
  const stageCounts = summary?.stageCounts || {};
  const onboardingStats = summary?.onboardingStats || { totalTasks: 0, doneTasks: 0 };
  const onboardingPercent =
    onboardingStats.totalTasks > 0
      ? Math.round((onboardingStats.doneTasks / onboardingStats.totalTasks) * 100)
      : 0;

  const pieData = ALL_STAGES.map((stage) => ({
    key: stage,
    name: STAGE_META[stage].label,
    value: stageCounts[stage] || 0,
    color: STAGE_META[stage].hex
  })).filter((item) => item.value > 0);

  const barData = (summary?.applicationsByJob || []).map((job) => ({
    id: job._id,
    name: job.title.length > 20 ? `${job.title.slice(0, 20)}…` : job.title,
    fullTitle: job.title,
    count: job.count
  }));

  const todayLabel = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }}>
      {/* Welcome Banner */}
      <Card
        style={{
          borderRadius: 16,
          border: 'none',
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #2563eb 100%)',
          color: '#fff'
        }}
        styles={{ body: { padding: '22px 26px' } }}
      >
        <Row justify="space-between" align="middle" gutter={[16, 16]}>
          <Col>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.72)', marginBottom: 4 }}>
              {todayLabel}
            </div>
            <Title level={4} style={{ color: '#fff', margin: 0, fontWeight: 600 }}>
              Xin chào, {user?.fullName || 'HR Manager'}
            </Title>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 4 }}>
              Hiện có <strong>{summary?.activePipelineCount ?? 0}</strong> hồ sơ đang xử lý,{' '}
              <strong>{summary?.upcomingInterviewsCount ?? 0}</strong> lịch phỏng vấn sắp tới và{' '}
              <strong>{summary?.totalCandidates ?? 0}</strong> tài khoản ứng viên.
            </div>
          </Col>
          <Col>
            <Space wrap>
              <Tag
                icon={<MailOutlined />}
                color={summary?.emailEnabled ? 'success' : 'default'}
                style={{ padding: '4px 10px', borderRadius: 999, margin: 0 }}
              >
                {summary?.emailEnabled ? 'SMTP Email: Đang bật' : 'SMTP Email: Chưa cấu hình'}
              </Tag>
              <Button
                icon={<PlusOutlined />}
                onClick={() => navigate('/admin/jobs')}
                style={{ fontWeight: 600 }}
              >
                Quản lý tin
              </Button>
              <Button
                type="primary"
                icon={<ArrowRightOutlined />}
                onClick={() => navigate('/admin/applications')}
                style={{ background: '#ffffff', color: '#1d4ed8', fontWeight: 600, border: 'none' }}
              >
                Xem hồ sơ
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* 4 KPI Cards */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}>
          <KpiCard
            loading={loading}
            title="Tin tuyển dụng đang mở"
            value={summary?.openJobs || 0}
            suffix={`/ ${summary?.totalJobs || 0} tin`}
            subtitle={`${summary?.closedJobs || 0} tin đã đóng`}
            icon={<ProfileOutlined />}
            color="#2563eb"
            bgSoft="#eff6ff"
          />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <KpiCard
            loading={loading}
            title="Tổng hồ sơ ứng viên"
            value={totalApplications}
            subtitle={`${stageCounts.applied || 0} hồ sơ mới chưa xử lý`}
            icon={<FileTextOutlined />}
            color="#7c3aed"
            bgSoft="#f5f3ff"
          />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <KpiCard
            loading={loading}
            title="Đã nhận việc (Hired)"
            value={stageCounts.hired || 0}
            subtitle={`Tỷ lệ chuyển đổi: ${summary?.hireRate ?? 0}%`}
            icon={<TeamOutlined />}
            color="#16a34a"
            bgSoft="#f0fdf4"
          />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <KpiCard
            loading={loading}
            title="Tiến độ Onboarding"
            value={`${onboardingPercent}%`}
            subtitle={`${onboardingStats.doneTasks}/${onboardingStats.totalTasks} đầu việc hoàn thành`}
            icon={<CheckCircleOutlined />}
            color="#ea580c"
            bgSoft="#fff7ed"
          />
        </Col>
      </Row>

      {/* Charts Row */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10}>
          <Card
            title="Tỷ lệ hồ sơ theo vòng"
            loading={loading}
            style={{ height: '100%', borderRadius: 14, borderColor: '#e2e8f0' }}
          >
            {pieData.length === 0 ? (
              <Empty description="Chưa có hồ sơ để vẽ biểu đồ" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <div style={{ width: '100%', height: 290, position: 'relative' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={62}
                      outerRadius={94}
                      paddingAngle={3}
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => [`${val} hồ sơ`, 'Số lượng']} />
                    <Legend verticalAlign="bottom" height={36} />
                  </PieChart>
                </ResponsiveContainer>
                <div
                  style={{
                    position: 'absolute',
                    top: '45%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    textAlign: 'center',
                    pointerEvents: 'none'
                  }}
                >
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>
                    {totalApplications}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>Tổng CV</div>
                </div>
              </div>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={14}>
          <Card
            title="Số lượng hồ sơ theo vị trí tuyển dụng"
            loading={loading}
            style={{ height: '100%', borderRadius: 14, borderColor: '#e2e8f0' }}
          >
            {barData.length === 0 ? (
              <Empty description="Chưa có dữ liệu ứng tuyển" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <div style={{ width: '100%', height: 290 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 10, right: 16, left: -12, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" interval={0} tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip
                      cursor={{ fill: '#f1f5f9' }}
                      labelFormatter={(_label, payload) => payload?.[0]?.payload?.fullTitle || _label}
                      formatter={(val) => [`${val} hồ sơ`, 'Số lượng']}
                    />
                    <Bar dataKey="count" fill="#2563eb" radius={[8, 8, 0, 0]} maxBarSize={52} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* Pipeline Breakdown + Applications by Job Table */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10}>
          <Card
            title="Phân bổ pipeline tuyển dụng"
            loading={loading}
            style={{ height: '100%', borderRadius: 14, borderColor: '#e2e8f0' }}
          >
            <Space direction="vertical" size={14} style={{ width: '100%' }}>
              {ALL_STAGES.map((stage) => {
                const count = stageCounts[stage] || 0;
                const percent = totalApplications > 0 ? Math.round((count / totalApplications) * 100) : 0;
                const meta = STAGE_META[stage];
                return (
                  <div
                    key={stage}
                    style={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/admin/applications?stage=${stage}`)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <Tag color={meta.antColor} style={{ borderRadius: 999 }}>
                        {meta.label}
                      </Tag>
                      <Text strong style={{ fontSize: 13 }}>
                        {count} hồ sơ <Text type="secondary">({percent}%)</Text>
                      </Text>
                    </div>
                    <Progress
                      percent={percent}
                      showInfo={false}
                      strokeColor={meta.hex}
                      trailColor="#e2e8f0"
                      size="small"
                    />
                  </div>
                );
              })}
            </Space>
          </Card>
        </Col>

        <Col xs={24} lg={14}>
          <Card
            title="Thống kê theo vị trí"
            extra={<Link to="/admin/jobs">Quản lý tin</Link>}
            loading={loading}
            style={{ height: '100%', borderRadius: 14, borderColor: '#e2e8f0' }}
          >
            <Table
              rowKey="_id"
              size="small"
              pagination={false}
              dataSource={summary?.applicationsByJob || []}
              locale={{ emptyText: 'Chưa có dữ liệu ứng tuyển' }}
              columns={[
                {
                  title: 'Vị trí',
                  dataIndex: 'title',
                  render: (text) => <Text strong>{text}</Text>
                },
                { title: 'Phòng ban', dataIndex: 'department' },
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
                  title: 'Số hồ sơ',
                  dataIndex: 'count',
                  align: 'right',
                  render: (count, record) => (
                    <Link to={`/admin/applications?jobId=${record._id}`}>
                      <Tag color="blue" style={{ fontWeight: 700, margin: 0, cursor: 'pointer' }}>
                        {count} CV
                      </Tag>
                    </Link>
                  )
                }
              ]}
            />
          </Card>
        </Col>
      </Row>

      {/* Recent Applications & Upcoming Interviews */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card
            title="Hồ sơ ứng tuyển mới nhất"
            extra={<Link to="/admin/applications">Xem tất cả</Link>}
            loading={loading}
            style={{ borderRadius: 14, borderColor: '#e2e8f0' }}
          >
            <Table
              rowKey="_id"
              size="small"
              pagination={false}
              scroll={{ x: 600 }}
              dataSource={summary?.recentApplications || []}
              locale={{ emptyText: 'Chưa có hồ sơ nào' }}
              columns={[
                {
                  title: 'Ứng viên',
                  render: (_, r) => (
                    <Space size={10}>
                      <Avatar
                        size={30}
                        style={{ background: '#e0e7ff', color: '#3730a3', fontWeight: 700, fontSize: 11 }}
                      >
                        {getInitials(r.candidate?.fullName)}
                      </Avatar>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{r.candidate?.fullName || '—'}</div>
                        <Link
                          to={`/admin/applications?id=${r._id}`}
                          style={{ fontSize: 11 }}
                        >
                          {r.trackingCode}
                        </Link>
                      </div>
                    </Space>
                  )
                },
                { title: 'Vị trí', render: (_, r) => r.jobId?.title || 'Tin đã xóa' },
                {
                  title: 'Vòng',
                  dataIndex: 'currentStage',
                  render: (stage) => {
                    const meta = STAGE_META[stage] || STAGE_META.applied;
                    return (
                      <Tag color={meta.antColor} style={{ borderRadius: 999 }}>
                        {meta.label}
                      </Tag>
                    );
                  }
                },
                {
                  title: 'Ngày nộp',
                  dataIndex: 'createdAt',
                  render: (value) => <Text type="secondary" style={{ fontSize: 12 }}>{formatDateTime(value)}</Text>
                }
              ]}
            />
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card
            title={
              <Space>
                <CalendarOutlined style={{ color: '#2563eb' }} />
                <span>Lịch phỏng vấn sắp tới</span>
              </Space>
            }
            loading={loading}
            style={{ height: '100%', borderRadius: 14, borderColor: '#e2e8f0' }}
          >
            {(summary?.upcomingInterviews || []).length === 0 ? (
              <Empty description="Chưa có lịch phỏng vấn sắp tới" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <List
                dataSource={summary.upcomingInterviews}
                renderItem={(item) => (
                  <List.Item
                    actions={[
                      <Link key="open" to={`/admin/applications?id=${item._id}`}>
                        Mở
                      </Link>
                    ]}
                  >
                    <List.Item.Meta
                      avatar={
                        <Avatar
                          style={{
                            background: '#eff6ff',
                            color: '#2563eb',
                            fontWeight: 700
                          }}
                        >
                          {getInitials(item.candidate?.fullName)}
                        </Avatar>
                      }
                      title={
                        <Text strong style={{ fontSize: 13 }}>
                          {item.candidate?.fullName || 'Ứng viên'}
                        </Text>
                      }
                      description={
                        <div style={{ fontSize: 12 }}>
                          <div>{item.jobId?.title || ''}</div>
                          <div style={{ color: '#2563eb', fontWeight: 600, marginTop: 2 }}>
                            {formatDateTime(item.interview?.scheduledAt)}
                          </div>
                          <Text type="secondary" ellipsis style={{ maxWidth: 220, fontSize: 11 }}>
                            {item.interview?.locationOrLink || 'Chưa cập nhật địa điểm'}
                          </Text>
                        </div>
                      }
                    />
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>
      </Row>
    </Space>
  );
}
