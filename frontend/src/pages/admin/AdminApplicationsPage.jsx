import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  DatePicker,
  Descriptions,
  Divider,
  Drawer,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Progress,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Timeline,
  Tooltip,
  Typography,
  message
} from 'antd';
import {
  CopyOutlined,
  DeleteOutlined,
  DownloadOutlined,
  EyeOutlined,
  FilePdfOutlined,
  LinkOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined
} from '@ant-design/icons';
import apiClient, { BACKEND_ORIGIN } from '../../api/client';
import {
  ALL_STAGES,
  formatDateTime,
  getInitials,
  isHttpUrl,
  STAGE_META
} from '../../constants/stages';

const { Text } = Typography;

export default function AdminApplicationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [applications, setApplications] = useState([]);
  const [stageStats, setStageStats] = useState({ all: 0 });
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [keyword, setKeyword] = useState('');
  const [jobFilter, setJobFilter] = useState(searchParams.get('jobId') || 'all');
  const [stageFilter, setStageFilter] = useState(searchParams.get('stage') || 'all');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [savingStage, setSavingStage] = useState(false);
  const [savingInterview, setSavingInterview] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [addingTask, setAddingTask] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState('');

  const [stageForm] = Form.useForm();
  const [interviewForm] = Form.useForm();

  async function fetchJobs() {
    try {
      const { data } = await apiClient.get('/jobs/admin/all');
      setJobs(data);
    } catch {
      // handled silently
    }
  }

  async function fetchStats(params = {}) {
    try {
      const query = {
        jobId: params.jobId ?? jobFilter,
        q: params.q ?? keyword
      };
      const { data } = await apiClient.get('/applications/stats', { params: query });
      setStageStats(data);
    } catch {
      // ignore badge fetch failure
    }
  }

  async function fetchApplications(params = {}) {
    setLoading(true);
    try {
      const query = {
        jobId: params.jobId ?? jobFilter,
        stage: params.stage ?? stageFilter,
        q: params.q ?? keyword
      };
      const { data } = await apiClient.get('/applications', { params: query });
      setApplications(data);
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể tải danh sách hồ sơ');
    } finally {
      setLoading(false);
    }
  }

  function refreshAll(params = {}) {
    fetchApplications(params);
    fetchStats(params);
  }

  function hydrateDetailForms(app) {
    stageForm.setFieldsValue({
      stage: app.currentStage,
      note: '',
      notifyCandidate: true
    });
    interviewForm.setFieldsValue({
      scheduledAt: app.interview?.scheduledAt ? dayjs(app.interview.scheduledAt) : null,
      locationOrLink: app.interview?.locationOrLink || '',
      interviewerName: app.interview?.interviewerName || '',
      score: app.interview?.score ?? null,
      feedback: app.interview?.feedback || '',
      notifyCandidate: true
    });
  }

  function formatEmailSuffix(emailStatus) {
    if (emailStatus === 'sent') return ' (đã gửi email thông báo)';
    if (emailStatus === 'failed') return ' (gửi email thất bại, kiểm tra SMTP)';
    if (emailStatus === 'disabled') return ' (chưa cấu hình SMTP)';
    return '';
  }

  async function openDetail(appOrId) {
    const id = typeof appOrId === 'string' ? appOrId : appOrId._id;
    try {
      const { data } = await apiClient.get(`/applications/${id}`);
      setSelectedApp(data);
      setNewTaskTitle('');
      hydrateDetailForms(data);
      setDrawerOpen(true);
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể tải chi tiết hồ sơ');
    }
  }

  useEffect(() => {
    fetchJobs();
    const initialJobId = searchParams.get('jobId') || 'all';
    const initialStage = searchParams.get('stage') || 'all';
    refreshAll({ jobId: initialJobId, stage: initialStage, q: '' });

    const initialId = searchParams.get('id');
    if (initialId) {
      openDetail(initialId);
    }
  }, []);

  function syncAppInList(updatedApp) {
    setSelectedApp(updatedApp);
    hydrateDetailForms(updatedApp);
    setApplications((prev) => prev.map((item) => (item._id === updatedApp._id ? updatedApp : item)));
  }

  async function handleUpdateStage(values) {
    if (!selectedApp) return;
    setSavingStage(true);
    try {
      const { data } = await apiClient.patch(`/applications/${selectedApp._id}/stage`, values);
      syncAppInList(data);
      fetchStats();
      message.success(`Đã cập nhật trạng thái hồ sơ${formatEmailSuffix(data.emailStatus)}`);
      if (stageFilter !== 'all' && data.currentStage !== stageFilter) {
        fetchApplications();
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể cập nhật trạng thái');
    } finally {
      setSavingStage(false);
    }
  }

  async function handleSaveInterview(values) {
    if (!selectedApp) return;
    setSavingInterview(true);
    try {
      const payload = {
        scheduledAt: values.scheduledAt ? values.scheduledAt.toISOString() : null,
        locationOrLink: values.locationOrLink || '',
        interviewerName: values.interviewerName || '',
        score: values.score ?? null,
        feedback: values.feedback || '',
        notifyCandidate: values.notifyCandidate !== false
      };
      const { data } = await apiClient.patch(`/applications/${selectedApp._id}/interview`, payload);
      syncAppInList(data);
      message.success(`Đã lưu thông tin phỏng vấn${formatEmailSuffix(data.emailStatus)}`);
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể lưu thông tin phỏng vấn');
    } finally {
      setSavingInterview(false);
    }
  }

  async function handleToggleOnboarding(taskId, isDone) {
    if (!selectedApp) return;
    try {
      const { data } = await apiClient.patch(
        `/applications/${selectedApp._id}/onboarding/${taskId}`,
        { isDone }
      );
      syncAppInList(data);
      message.success('Đã cập nhật checklist onboarding');
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể cập nhật checklist');
    }
  }

  async function handleAddOnboardingTask() {
    if (!selectedApp || !newTaskTitle.trim()) return;
    setAddingTask(true);
    try {
      const { data } = await apiClient.post(`/applications/${selectedApp._id}/onboarding`, {
        title: newTaskTitle.trim()
      });
      syncAppInList(data);
      setNewTaskTitle('');
      message.success('Đã thêm đầu việc onboarding');
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể thêm đầu việc');
    } finally {
      setAddingTask(false);
    }
  }

  async function handleDeleteOnboardingTask(taskId) {
    if (!selectedApp) return;
    try {
      const { data } = await apiClient.delete(
        `/applications/${selectedApp._id}/onboarding/${taskId}`
      );
      syncAppInList(data);
      message.success('Đã xóa đầu việc onboarding');
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể xóa đầu việc');
    }
  }

  async function handleDeleteApplication(id) {
    try {
      await apiClient.delete(`/applications/${id}`);
      message.success('Đã xóa hồ sơ ứng tuyển');
      if (selectedApp?._id === id) {
        handleCloseDrawer();
      }
      refreshAll();
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể xóa hồ sơ');
    }
  }

  async function handleExportCsv() {
    setExporting(true);
    try {
      const response = await apiClient.get('/applications/export', {
        params: { jobId: jobFilter, stage: stageFilter, q: keyword },
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `mini-ats-applications-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      message.success('Đã xuất file CSV thành công');
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể xuất file CSV');
    } finally {
      setExporting(false);
    }
  }

  async function copyTrackingCode(code) {
    try {
      await navigator.clipboard.writeText(code);
      message.success(`Đã sao chép mã ${code}`);
    } catch {
      message.warning('Không thể sao chép tự động');
    }
  }

  function handleJobChange(nextJobId) {
    setJobFilter(nextJobId);
    const nextParams = new URLSearchParams(searchParams);
    if (nextJobId === 'all') nextParams.delete('jobId');
    else nextParams.set('jobId', nextJobId);
    nextParams.delete('id');
    setSearchParams(nextParams);
    refreshAll({ jobId: nextJobId });
  }

  function handleStageTabChange(nextStage) {
    setStageFilter(nextStage);
    const nextParams = new URLSearchParams(searchParams);
    if (nextStage === 'all') nextParams.delete('stage');
    else nextParams.set('stage', nextStage);
    nextParams.delete('id');
    setSearchParams(nextParams);
    fetchApplications({ stage: nextStage });
  }

  function handleCloseDrawer() {
    setDrawerOpen(false);
    const nextParams = new URLSearchParams(searchParams);
    if (nextParams.has('id')) {
      nextParams.delete('id');
      setSearchParams(nextParams);
    }
  }

  const onboardingTasks = selectedApp?.onboardingTasks || [];
  const onboardingDone = onboardingTasks.filter((t) => t.isDone).length;
  const onboardingPercent =
    onboardingTasks.length > 0 ? Math.round((onboardingDone / onboardingTasks.length) * 100) : 0;

  return (
    <Card
      style={{ borderRadius: 14, borderColor: '#e2e8f0' }}
      title={`Quản lý hồ sơ ứng viên (${applications.length})`}
      extra={
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={() => refreshAll()}>
            Làm mới
          </Button>
          <Button icon={<DownloadOutlined />} loading={exporting} onClick={handleExportCsv}>
            Xuất CSV
          </Button>
        </Space>
      }
    >
      <Tabs
        activeKey={stageFilter}
        onChange={handleStageTabChange}
        items={[
          {
            key: 'all',
            label: (
              <Space size={6}>
                <span>Tất cả</span>
                <Badge count={stageStats.all || 0} showZero color="#475569" overflowCount={999} />
              </Space>
            )
          },
          ...ALL_STAGES.map((stage) => ({
            key: stage,
            label: (
              <Space size={6}>
                <span>{STAGE_META[stage].label}</span>
                <Badge
                  count={stageStats[stage] || 0}
                  showZero
                  color={STAGE_META[stage].hex}
                  overflowCount={999}
                />
              </Space>
            )
          }))
        ]}
      />

      <Space wrap style={{ marginBottom: 16 }}>
        <Input
          allowClear
          style={{ width: 290 }}
          placeholder="Tìm mã hồ sơ, tên, email, SĐT..."
          prefix={<SearchOutlined />}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onPressEnter={() => refreshAll({ q: keyword })}
        />
        <Select
          style={{ width: 250 }}
          value={jobFilter}
          onChange={handleJobChange}
          options={[
            { value: 'all', label: 'Tất cả vị trí tuyển dụng' },
            ...jobs.map((job) => ({ value: job._id, label: job.title }))
          ]}
        />
        <Button type="primary" ghost onClick={() => refreshAll({ q: keyword })}>
          Lọc
        </Button>
      </Space>

      <Table
        rowKey="_id"
        loading={loading}
        dataSource={applications}
        scroll={{ x: 980 }}
        pagination={{ pageSize: 10, showSizeChanger: false }}
        locale={{ emptyText: <Empty description="Chưa có hồ sơ ứng tuyển phù hợp" /> }}
        columns={[
          {
            title: 'Ứng viên',
            render: (_, record) => (
              <Space size={10}>
                <Avatar
                  size={36}
                  style={{
                    background: 'linear-gradient(135deg, #e0e7ff 0%, #dbeafe 100%)',
                    color: '#1d4ed8',
                    fontWeight: 700
                  }}
                >
                  {getInitials(record.candidate?.fullName)}
                </Avatar>
                <div>
                  <div style={{ fontWeight: 600, color: '#0f172a' }}>{record.candidate?.fullName}</div>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {record.candidate?.email} • {record.candidate?.phone}
                  </Text>
                </div>
              </Space>
            )
          },
          {
            title: 'Mã & Vị trí',
            render: (_, record) => (
              <div>
                <div style={{ fontWeight: 500 }}>{record.jobId?.title || <Text type="secondary">Tin đã xóa</Text>}</div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {record.trackingCode}
                </Text>
              </div>
            )
          },
          {
            title: 'Vòng hiện tại',
            dataIndex: 'currentStage',
            render: (stage) => {
              const meta = STAGE_META[stage] || STAGE_META.applied;
              return (
                <Tag color={meta.antColor} style={{ borderRadius: 999, fontWeight: 600 }}>
                  {meta.label}
                </Tag>
              );
            }
          },
          {
            title: 'Phỏng vấn / Điểm',
            render: (_, record) => (
              <div style={{ fontSize: 12 }}>
                {record.interview?.scheduledAt ? (
                  <div>{formatDateTime(record.interview.scheduledAt)}</div>
                ) : (
                  <Text type="secondary">Chưa đặt lịch</Text>
                )}
                {record.interview?.score !== null && record.interview?.score !== undefined && (
                  <Tag color={record.interview.score >= 7 ? 'green' : record.interview.score >= 5 ? 'orange' : 'red'} style={{ marginTop: 2 }}>
                    Điểm: {record.interview.score}/10
                  </Tag>
                )}
              </div>
            )
          },
          {
            title: 'Ngày nộp',
            dataIndex: 'createdAt',
            render: (value) => (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {formatDateTime(value)}
              </Text>
            )
          },
          {
            title: 'Thao tác',
            width: 195,
            render: (_, record) => (
              <Space size={6}>
                <Button size="small" type="primary" onClick={() => openDetail(record)}>
                  Xử lý
                </Button>
                <Tooltip title="Xem nhanh CV PDF">
                  <Button
                    size="small"
                    icon={<FilePdfOutlined />}
                    onClick={() => setPdfPreviewUrl(`${BACKEND_ORIGIN}${record.candidate?.cvUrl}`)}
                  />
                </Tooltip>
                <Popconfirm
                  title="Xóa hồ sơ ứng tuyển này?"
                  description="Thao tác này không thể hoàn tác."
                  okText="Xóa"
                  cancelText="Hủy"
                  onConfirm={() => handleDeleteApplication(record._id)}
                >
                  <Tooltip title="Xóa hồ sơ">
                    <Button size="small" danger icon={<DeleteOutlined />} />
                  </Tooltip>
                </Popconfirm>
              </Space>
            )
          }
        ]}
      />

      {/* Detail Drawer */}
      <Drawer
        title={
          selectedApp ? (
            <Space size={12}>
              <Avatar
                size={38}
                style={{
                  background: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
                  fontWeight: 700
                }}
              >
                {getInitials(selectedApp.candidate?.fullName)}
              </Avatar>
              <div style={{ lineHeight: 1.25 }}>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{selectedApp.candidate?.fullName}</div>
                <Space size={6} style={{ fontSize: 12, color: '#64748b', fontWeight: 400 }}>
                  <span>{selectedApp.trackingCode}</span>
                  <Tooltip title="Sao chép mã">
                    <CopyOutlined
                      style={{ cursor: 'pointer', color: '#2563eb' }}
                      onClick={() => copyTrackingCode(selectedApp.trackingCode)}
                    />
                  </Tooltip>
                </Space>
              </div>
            </Space>
          ) : (
            'Chi tiết hồ sơ'
          )
        }
        width={640}
        open={drawerOpen}
        onClose={handleCloseDrawer}
        extra={
          selectedApp && (
            <Space>
              <Button
                size="small"
                icon={<EyeOutlined />}
                onClick={() => setPdfPreviewUrl(`${BACKEND_ORIGIN}${selectedApp.candidate?.cvUrl}`)}
              >
                Xem CV
              </Button>
              <Button
                size="small"
                icon={<FilePdfOutlined />}
                href={`${BACKEND_ORIGIN}${selectedApp.candidate?.cvUrl}`}
                target="_blank"
                rel="noreferrer"
              >
                Mở tab mới
              </Button>
            </Space>
          )
        }
      >
        {selectedApp && (
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="Vị trí ứng tuyển">
                <Text strong>{selectedApp.jobId?.title || 'Tin đã xóa'}</Text>
                {selectedApp.jobId?.department && (
                  <Tag color="blue" style={{ marginLeft: 8 }}>
                    {selectedApp.jobId.department}
                  </Tag>
                )}
              </Descriptions.Item>
              <Descriptions.Item label="Email">{selectedApp.candidate?.email}</Descriptions.Item>
              <Descriptions.Item label="Số điện thoại">{selectedApp.candidate?.phone}</Descriptions.Item>
              <Descriptions.Item label="Ngày nộp">
                {formatDateTime(selectedApp.createdAt)}
              </Descriptions.Item>
              <Descriptions.Item label="Thư giới thiệu">
                {selectedApp.candidate?.note || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái hiện tại">
                <Tag
                  color={(STAGE_META[selectedApp.currentStage] || STAGE_META.applied).antColor}
                  style={{ borderRadius: 999, fontWeight: 600 }}
                >
                  {(STAGE_META[selectedApp.currentStage] || STAGE_META.applied).label}
                </Tag>
              </Descriptions.Item>
            </Descriptions>

            <Divider orientation="left" style={{ margin: '8px 0' }}>
              Chuyển vòng tuyển dụng
            </Divider>
            <Form form={stageForm} layout="vertical" onFinish={handleUpdateStage}>
              <Form.Item name="stage" label="Vòng mới" rules={[{ required: true }]}>
                <Select
                  options={ALL_STAGES.map((stage) => ({
                    value: stage,
                    label: STAGE_META[stage].label
                  }))}
                />
              </Form.Item>
              <Form.Item name="note" label="Ghi chú chuyển vòng">
                <Input placeholder="Ví dụ: Đạt yêu cầu sàng lọc CV, mời phỏng vấn kỹ thuật..." />
              </Form.Item>
              <Form.Item name="notifyCandidate" valuePropName="checked" style={{ marginBottom: 12 }}>
                <Checkbox>Gửi email thông báo cho ứng viên (khi đã cấu hình SMTP)</Checkbox>
              </Form.Item>
              <Button type="primary" htmlType="submit" loading={savingStage}>
                Cập nhật vòng tuyển dụng
              </Button>
            </Form>

            <Divider orientation="left" style={{ margin: '8px 0' }}>
              Lịch phỏng vấn &amp; Đánh giá nội bộ
            </Divider>
            <Form form={interviewForm} layout="vertical" onFinish={handleSaveInterview}>
              <Space style={{ display: 'flex' }} size="middle" align="start">
                <Form.Item name="scheduledAt" label="Thời gian phỏng vấn" style={{ flex: 1 }}>
                  <DatePicker
                    showTime={{ format: 'HH:mm' }}
                    format="DD/MM/YYYY HH:mm"
                    style={{ width: '100%' }}
                    placeholder="Chọn ngày giờ"
                  />
                </Form.Item>
                <Form.Item name="score" label="Điểm (0 - 10)" style={{ width: 150 }}>
                  <InputNumber min={0} max={10} step={0.5} style={{ width: '100%' }} placeholder="0 - 10" />
                </Form.Item>
              </Space>
              <Form.Item
                name="locationOrLink"
                label="Địa điểm hoặc Link phỏng vấn"
                extra={
                  isHttpUrl(selectedApp.interview?.locationOrLink) && (
                    <a
                      href={selectedApp.interview.locationOrLink}
                      target="_blank"
                      rel="noreferrer"
                      style={{ fontSize: 12 }}
                    >
                      <LinkOutlined /> Mở link phỏng vấn đã lưu
                    </a>
                  )
                }
              >
                <Input placeholder="Phòng họp Tầng 3 hoặc https://meet.google.com/..." />
              </Form.Item>
              <Form.Item name="interviewerName" label="Người phỏng vấn">
                <Input placeholder="Ví dụ: Nguyễn Minh Khoa (Tech Lead)" />
              </Form.Item>
              <Form.Item name="feedback" label="Nhận xét nội bộ (ẩn với ứng viên)">
                <Input.TextArea rows={3} placeholder="Ghi chú ưu/nhược điểm của ứng viên..." />
              </Form.Item>
              <Form.Item name="notifyCandidate" valuePropName="checked" style={{ marginBottom: 12 }}>
                <Checkbox>Gửi email thông báo lịch phỏng vấn cho ứng viên (khi đã cấu hình SMTP)</Checkbox>
              </Form.Item>
              <Button type="primary" htmlType="submit" loading={savingInterview}>
                Lưu lịch phỏng vấn &amp; đánh giá
              </Button>
            </Form>

            {(selectedApp.currentStage === 'hired' || onboardingTasks.length > 0) && (
              <>
                <Divider orientation="left" style={{ margin: '8px 0' }}>
                  Checklist Onboarding ({onboardingDone}/{onboardingTasks.length})
                </Divider>
                <Progress percent={onboardingPercent} strokeColor="#16a34a" />
                <Space direction="vertical" style={{ width: '100%' }} size={8}>
                  {onboardingTasks.map((task) => (
                    <div
                      key={task._id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '8px 12px',
                        borderRadius: 8,
                        background: task.isDone ? '#f0fdf4' : '#f8fafc',
                        border: '1px solid #e2e8f0'
                      }}
                    >
                      <Checkbox
                        checked={task.isDone}
                        onChange={(e) => handleToggleOnboarding(task._id, e.target.checked)}
                      >
                        <Text delete={task.isDone}>{task.title}</Text>
                      </Checkbox>
                      <Popconfirm
                        title="Xóa đầu việc này?"
                        onConfirm={() => handleDeleteOnboardingTask(task._id)}
                        okText="Xóa"
                        cancelText="Hủy"
                      >
                        <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                      </Popconfirm>
                    </div>
                  ))}
                </Space>

                <Space.Compact style={{ width: '100%', marginTop: 8 }}>
                  <Input
                    placeholder="Thêm đầu việc onboarding mới..."
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    onPressEnter={handleAddOnboardingTask}
                  />
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    loading={addingTask}
                    onClick={handleAddOnboardingTask}
                  >
                    Thêm
                  </Button>
                </Space.Compact>
              </>
            )}

            <Divider orientation="left" style={{ margin: '8px 0' }}>
              Lịch sử chuyển vòng
            </Divider>
            <Timeline
              items={[...(selectedApp.stageHistory || [])].reverse().map((item) => {
                const meta = STAGE_META[item.stage] || STAGE_META.applied;
                return {
                  color: meta.hex,
                  children: (
                    <div>
                      <Space size="small">
                        <Tag color={meta.antColor} style={{ borderRadius: 999 }}>
                          {meta.label}
                        </Tag>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {formatDateTime(item.changedAt)}
                        </Text>
                      </Space>
                      <div style={{ marginTop: 4, fontSize: 13 }}>{item.note}</div>
                    </div>
                  )
                };
              })}
            />
          </Space>
        )}
      </Drawer>

      {/* Inline PDF Preview Modal */}
      <Modal
        title="Xem trước CV ứng viên (PDF)"
        open={Boolean(pdfPreviewUrl)}
        onCancel={() => setPdfPreviewUrl('')}
        width={900}
        footer={[
          <Button key="open" type="primary" href={pdfPreviewUrl} target="_blank" rel="noreferrer">
            Mở ở tab mới / Tải xuống
          </Button>,
          <Button key="close" onClick={() => setPdfPreviewUrl('')}>
            Đóng
          </Button>
        ]}
      >
        {pdfPreviewUrl && (
          <iframe
            title="CV Preview"
            src={pdfPreviewUrl}
            style={{ width: '100%', height: '70vh', border: '1px solid #e2e8f0', borderRadius: 8 }}
          />
        )}
      </Modal>
    </Card>
  );
}
