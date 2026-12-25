import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ChakraProvider } from '@chakra-ui/react';
import { ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import App from './App';
import chakraTheme from './theme/chakraTheme';
import './index.css';

dayjs.locale('vi');

const FONT_STACK =
  "'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      {/* resetCSS={false} prevents Chakra UI global reset from overriding Ant Design styles */}
      <ChakraProvider resetCSS={false} theme={chakraTheme}>
        <ConfigProvider
          locale={viVN}
          theme={{
            token: {
              colorPrimary: '#2563eb',
              colorInfo: '#2563eb',
              colorSuccess: '#16a34a',
              colorWarning: '#ea580c',
              colorError: '#dc2626',
              colorBgLayout: '#f1f5f9',
              borderRadius: 10,
              fontFamily: FONT_STACK,
              fontSize: 14
            },
            components: {
              Card: {
                borderRadiusLG: 14
              },
              Button: {
                borderRadius: 8,
                fontWeight: 500
              },
              Table: {
                headerBg: '#f8fafc'
              }
            }
          }}
        >
          <App />
        </ConfigProvider>
      </ChakraProvider>
    </BrowserRouter>
  </React.StrictMode>
);
