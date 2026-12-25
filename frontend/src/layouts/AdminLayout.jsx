import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Avatar, Button, Dropdown, Layout, Menu, Result, Tag, Typography } from 'antd';
import {
  DashboardOutlined,
  DownOutlined,
  GlobalOutlined,
  IdcardOutlined,
  LogoutOutlined,
  ProfileOutlined,
  TeamOutlined,
  UserOutlined
} from '@ant-design/icons';
import BrandLogo from '../components/BrandLogo';
import AdminProfileModal from '../components/AdminProfileModal';
import { getInitials } from '../constants/stages';
import {
  AUTH_CHANGED_EVENT,
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  isHrUser
} from '../utils/auth';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const PAGE_TITLES = {
  '/admin/dashboard': { title: 'Tổng quan tuyển dụng', sub: 'Theo dõi chỉ số và hiệu suất pipeline' },
  '/admin/jobs': { title: 'Quản lý tin tuyển dụng', sub: 'Đăng mới, chỉnh sửa và đóng/mở vị trí' },
  '/admin/applications': {
    title: 'Quản lý hồ sơ ứng viên',
    sub: 'Sàng lọc CV, đặt lịch phỏng vấn và onboarding'
  },
  '/admin/candidates': {
    title: 'Tài khoản ứng viên',
    sub: 'Quản lý tài khoản đăng ký, trạng thái truy cập và lịch sử ứng tuyển'
  }
};

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [profileOpen, setProfileOpen] = useState(false);
  const [session, setSession] = useState({
    token: getStoredToken(),
    user: getStoredUser()
  });

  useEffect(() => {
    const syncAuth = () => {
      setSession({ token: getStoredToken(), user: getStoredUser() });
    };
    window.addEventListener(AUTH_CHANGED_EVENT, syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  if (!session.token) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!isHrUser(session.user)) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f1f5f9',
          padding: 24
        }}
      >
        <Result
          status="403"
          title="Không có quyền truy cập"
          subTitle="Khu vực này chỉ dành cho tài khoản HR / Quản trị tuyển dụng."
          extra={[
            <Button key="home" type="primary" onClick={() => navigate('/')}>
              Về trang việc làm
            </Button>,
            <Button
              key="logout"
              onClick={() => {
                clearAuthSession();
                navigate('/admin/login');
              }}
            >
              Đăng nhập tài khoản HR
            </Button>
          ]}
        />
      </div>
    );
  }

  function handleLogout() {
    clearAuthSession();
    navigate('/admin/login');
  }

  let selectedKey = '/admin/dashboard';
  if (location.pathname.startsWith('/admin/jobs')) {
    selectedKey = '/admin/jobs';
  } else if (location.pathname.startsWith('/admin/applications')) {
    selectedKey = '/admin/applications';
  } else if (location.pathname.startsWith('/admin/candidates')) {
    selectedKey = '/admin/candidates';
  }

  const pageInfo = PAGE_TITLES[selectedKey] || PAGE_TITLES['/admin/dashboard'];

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: 'Thông tin & Đổi mật khẩu',
      onClick: () => setProfileOpen(true)
    },
    {
      key: 'public',
      icon: <GlobalOutlined />,
      label: 'Xem trang tuyển dụng',
      onClick: () => navigate('/')
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Đăng xuất',
      danger: true,
      onClick: handleLogout
    }
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        width={240}
        breakpoint="lg"
        collapsedWidth="0"
        style={{
          background: '#0f172a',
          boxShadow: '2px 0 12px rgba(15, 23, 42, 0.08)'
        }}
      >
        <div
          style={{
            padding: '20px 18px 18px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            cursor: 'pointer'
          }}
          onClick={() => navigate('/admin/dashboard')}
        >
          <BrandLogo dark subtitle="HR Console" compact />
        </div>

        <div style={{ padding: '14px 10px' }}>
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: '#64748b',
              padding: '0 12px 8px',
              textTransform: 'uppercase'
            }}
          >
            Quản trị tuyển dụng
          </div>
          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={[selectedKey]}
            onClick={({ key }) => navigate(key)}
            style={{ background: 'transparent', borderRight: 0 }}
            items={[
              { key: '/admin/dashboard', icon: <DashboardOutlined />, label: 'Tổng quan' },
              { key: '/admin/jobs', icon: <ProfileOutlined />, label: 'Tin tuyển dụng' },
              { key: '/admin/applications', icon: <TeamOutlined />, label: 'Hồ sơ ứng viên' },
              { key: '/admin/candidates', icon: <IdcardOutlined />, label: 'Tài khoản ứng viên' }
            ]}
          />

          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: '#64748b',
              padding: '20px 12px 8px',
              textTransform: 'uppercase'
            }}
          >
            Lối tắt
          </div>
          <Menu
            theme="dark"
            mode="inline"
            selectable={false}
            onClick={({ key }) => navigate(key)}
            style={{ background: 'transparent', borderRight: 0 }}
            items={[{ key: '/', icon: <GlobalOutlined />, label: 'Trang tuyển dụng' }]}
          />
        </div>
      </Sider>

      <Layout style={{ background: '#f1f5f9' }}>
        <Header
          style={{
            background: '#ffffff',
            padding: '0 24px',
            height: 68,
            lineHeight: 'normal',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid #e2e8f0',
            position: 'sticky',
            top: 0,
            zIndex: 20
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', lineHeight: 1.25 }}>
              {pageInfo.title}
            </div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{pageInfo.sub}</div>
          </div>

          <Dropdown menu={{ items: userMenuItems }} trigger={['click']} placement="bottomRight">
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '6px 10px',
                borderRadius: 10,
                cursor: 'pointer',
                border: '1px solid #e2e8f0',
                background: '#f8fafc'
              }}
            >
              <Avatar
                size={32}
                style={{
                  background: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
                  fontWeight: 700,
                  fontSize: 12
                }}
              >
                {getInitials(session.user?.fullName)}
              </Avatar>
              <div style={{ lineHeight: 1.2 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>
                  {session.user?.fullName || 'HR Manager'}
                </div>
                <Tag
                  color="blue"
                  style={{ fontSize: 10, lineHeight: '14px', padding: '0 5px', margin: 0, borderRadius: 4 }}
                >
                  HR Admin
                </Tag>
              </div>
              <DownOutlined style={{ fontSize: 10, color: '#64748b' }} />
            </div>
          </Dropdown>
        </Header>

        <Content style={{ padding: '24px', maxWidth: 1400, width: '100%', margin: '0 auto' }}>
          <Outlet />
        </Content>
      </Layout>

      <AdminProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        user={session.user}
      />
    </Layout>
  );
}
