import { useEffect, useState } from 'react';
import { Button, Form, Input, Modal, Tabs, message } from 'antd';
import apiClient from '../api/client';
import { saveAuthSession } from '../utils/auth';

export default function AdminProfileModal({ open, onClose, user }) {
  const [profileForm] = Form.useForm();
  const [passwordForm] = Form.useForm();
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (open) {
      profileForm.setFieldsValue({
        email: user?.email || '',
        fullName: user?.fullName || '',
        phone: user?.phone || ''
      });
      passwordForm.resetFields();
    }
  }, [open, user, profileForm, passwordForm]);

  async function handleSaveProfile(values) {
    setSavingProfile(true);
    try {
      const { data } = await apiClient.patch('/auth/profile', {
        fullName: values.fullName.trim(),
        phone: (values.phone || '').trim()
      });
      saveAuthSession(data.token, data.user);
      message.success('Đã cập nhật thông tin tài khoản');
      onClose();
    } catch (err) {
      message.error(err.response?.data?.message || 'Cập nhật thất bại');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(values) {
    setSavingPassword(true);
    try {
      await apiClient.patch('/auth/password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword
      });
      message.success('Đổi mật khẩu thành công');
      passwordForm.resetFields();
      onClose();
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể đổi mật khẩu');
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <Modal title="Tài khoản HR" open={open} onCancel={onClose} footer={null} destroyOnClose width={460}>
      <Tabs
        items={[
          {
            key: 'profile',
            label: 'Thông tin cá nhân',
            children: (
              <Form form={profileForm} layout="vertical" onFinish={handleSaveProfile}>
                <Form.Item name="email" label="Email đăng nhập">
                  <Input disabled />
                </Form.Item>
                <Form.Item
                  name="fullName"
                  label="Họ và tên"
                  rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}
                >
                  <Input />
                </Form.Item>
                <Form.Item name="phone" label="Số điện thoại">
                  <Input placeholder="02839998888" />
                </Form.Item>
                <Button type="primary" htmlType="submit" block loading={savingProfile}>
                  Lưu thay đổi
                </Button>
              </Form>
            )
          },
          {
            key: 'password',
            label: 'Đổi mật khẩu',
            children: (
              <Form form={passwordForm} layout="vertical" onFinish={handleChangePassword}>
                <Form.Item
                  name="currentPassword"
                  label="Mật khẩu hiện tại"
                  rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại' }]}
                >
                  <Input.Password />
                </Form.Item>
                <Form.Item
                  name="newPassword"
                  label="Mật khẩu mới"
                  rules={[
                    { required: true, message: 'Vui lòng nhập mật khẩu mới' },
                    { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự' }
                  ]}
                >
                  <Input.Password />
                </Form.Item>
                <Form.Item
                  name="confirmPassword"
                  label="Xác nhận mật khẩu mới"
                  dependencies={['newPassword']}
                  rules={[
                    { required: true, message: 'Vui lòng xác nhận mật khẩu mới' },
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (!value || getFieldValue('newPassword') === value) {
                          return Promise.resolve();
                        }
                        return Promise.reject(new Error('Mật khẩu xác nhận không khớp'));
                      }
                    })
                  ]}
                >
                  <Input.Password />
                </Form.Item>
                <Button type="primary" htmlType="submit" block loading={savingPassword}>
                  Cập nhật mật khẩu
                </Button>
              </Form>
            )
          }
        ]}
      />
    </Modal>
  );
}
