import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Button, Card, Form, Input, Space, Typography } from 'antd';
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  LockOutlined,
  MailOutlined
} from '@ant-design/icons';
import apiClient from '../../api/client';
import BrandLogo from '../../components/BrandLogo';
import { saveAuthSession } from '../../utils/auth';

const { Title, Text } = Typography;

const FEATURES = [
  'Quản lý tập trung tin tuyển dụng, hồ sơ ứng viên và tài khoản người dùng',
  'Chuyển vòng mượt mà, đặt lịch phỏng vấn và gửi thông báo tự động',
  'Dashboard báo cáo trực quan và xuất dữ liệu tuyển dụng chuẩn CSV'
];

export default function LoginPage() {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function onFinish(values) {
    setLoading(true);
    setErrorMsg('');
    try {
      const { data } = await apiClient.post('/auth/login', {
        email: values.email.trim(),
        password: values.password
      });
      if (data.user?.role !== 'hr') {
        setErrorMsg('Tài khoản này không có quyền truy cập Cổng Quản trị HR.');
        return;
      }
      saveAuthSession(data.token, data.user);
      navigate('/admin/dashboard');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexWrap: 'wrap', background: '#f8fafc' }}>
      {/* Left Showcase Panel */}
      <div
        className="ats-hero-bg"
        style={{
          flex: '1 1 420px',
          color: '#ffffff',
          padding: '48px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <div className="ats-dot-grid" style={{ position: 'absolute', inset: 0, opacity: 0.35 }} />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <Link to="/" style={{ textDecoration: 'none' }}>
            <BrandLogo dark subtitle="HR Console" />
          </Link>
        </div>

        <div style={{ position: 'relative', zIndex: 1, maxWidth: 460, margin: '48px 0' }}>
          <Title
            level={1}
            style={{ color: '#fff', fontSize: 32, fontWeight: 600, lineHeight: 1.28, marginTop: 0 }}
          >
            Quản trị quy trình tuyển dụng tập trung &amp; minh bạch
          </Title>
          <Text
            style={{
              color: 'rgba(255,255,255,0.75)',
              fontSize: 14.5,
              display: 'block',
              marginBottom: 28,
              lineHeight: 1.65
            }}
          >
            Đồng bộ hồ sơ ứng viên, lịch phỏng vấn, tài khoản đăng ký và tiến độ onboarding trên một
            không gian làm việc duy nhất.
          </Text>

          <Space direction="vertical" size={14}>
            {FEATURES.map((item) => (
              <div key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <CheckCircleOutlined style={{ color: '#93c5fd', fontSize: 15, marginTop: 4 }} />
                <span style={{ color: 'rgba(255,255,255,0.88)', fontSize: 14, lineHeight: 1.55 }}>
                  {item}
                </span>
              </div>
            ))}
          </Space>
        </div>

        <div style={{ position: 'relative', zIndex: 1, fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>
          © {new Date().getFullYear()} Mini ATS. Bảo lưu mọi quyền.
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div
        style={{
          flex: '1 1 420px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px 24px'
        }}
      >
        <Card
          style={{
            width: '100%',
            maxWidth: 400,
            borderRadius: 16,
            boxShadow: '0 12px 32px -18px rgba(15, 23, 42, 0.14)',
            borderColor: '#e2e8f0'
          }}
          styles={{ body: { padding: '32px 28px' } }}
        >
          <Title level={3} style={{ marginTop: 0, marginBottom: 6, color: '#0f172a', fontWeight: 600 }}>
            Đăng nhập Cổng HR
          </Title>
          <Text type="secondary" style={{ display: 'block', marginBottom: 24, fontSize: 13.5 }}>
            Sử dụng tài khoản quản trị tuyển dụng để tiếp tục
          </Text>

          {errorMsg && (
            <Alert type="error" message={errorMsg} showIcon style={{ marginBottom: 16, borderRadius: 10 }} />
          )}

          <Form form={form} layout="vertical" size="large" onFinish={onFinish}>
            <Form.Item
              label="Email"
              name="email"
              rules={[
                { required: true, message: 'Vui lòng nhập email' },
                { type: 'email', message: 'Email không hợp lệ' }
              ]}
            >
              <Input prefix={<MailOutlined style={{ color: '#94a3b8' }} />} placeholder="name@company.com" />
            </Form.Item>
            <Form.Item
              label="Mật khẩu"
              name="password"
              rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
            >
              <Input.Password prefix={<LockOutlined style={{ color: '#94a3b8' }} />} placeholder="Nhập mật khẩu" />
            </Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              block
              loading={loading}
              style={{ height: 44, fontWeight: 500, marginTop: 4 }}
            >
              Đăng nhập
            </Button>
          </Form>

          <div style={{ marginTop: 22, textAlign: 'center', fontSize: 13 }}>
            <Link to="/" style={{ color: '#64748b' }}>
              <ArrowLeftOutlined style={{ marginRight: 6 }} />
              Quay lại trang tuyển dụng
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
