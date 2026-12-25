# CHANGELOG — Mini ATS (Hệ thống quản lý quy trình tuyển dụng cho SMEs)

> Tài liệu này thay thế `README.md` và là nơi duy nhất mô tả tổng quan, hướng dẫn chạy, danh sách API và lịch sử thay đổi của dự án theo [DE_CUONG_DE_TAI.md](DE_CUONG_DE_TAI.md).

## Tổng quan dự án

- **Đề tài:** Xây dựng hệ thống quản lý quy trình tuyển dụng cho doanh nghiệp vừa và nhỏ (Mini ATS).
- **Kiến trúc:** Tách rời Frontend & Backend (Client–Server RESTful API).
  - **Frontend (`frontend/`):** React.js (Vite), React Router, Axios, **Chakra UI** (cổng Public cho Ứng viên) + **Ant Design** (cổng Quản trị HR), **Recharts** (biểu đồ Dashboard).
  - **Backend (`backend/`):** Node.js, Express.js, Mongoose (MongoDB), JWT, `bcryptjs`, `multer` (upload CV PDF giới hạn 5MB), `nodemailer` (gửi email thông báo qua SMTP — tùy chọn).
- **Database:** MongoDB gồm 3 collection tinh gọn: `users`, `jobs`, `applications` (nhúng thông tin phỏng vấn, checklist onboarding và lịch sử chuyển vòng).

## Hướng dẫn cài đặt & chạy dự án

### Yêu cầu môi trường
- Node.js (khuyến nghị LTS 18+ hoặc 20+)
- MongoDB đang chạy cục bộ tại `mongodb://127.0.0.1:27017` (hoặc cập nhật `MONGO_URI` sang MongoDB Atlas)

### 1. Backend (`backend/`)
Sao chép `backend/.env.example` thành `backend/.env` và chỉnh lại biến môi trường nếu cần:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/MiniATS
JWT_SECRET=thay_doi_chuoi_bi_mat_nay_khi_chay_that
CLIENT_URL=http://localhost:5173
```

Cài đặt thư viện, nạp dữ liệu mẫu và chạy server:
```powershell
cd backend
npm install
npm run seed
npm run dev
```
Backend chạy tại `http://localhost:5000` (health check: `GET /api/health`).

### 2. Frontend (`frontend/`)
Mở terminal thứ hai:
```powershell
cd frontend
npm install
npm run dev
```
Ứng dụng React chạy tại `http://localhost:5173`.

### 3. Build production (Frontend)
```powershell
cd frontend
npm run build
```

### 4. Cấu hình Email thông báo (tùy chọn — Nodemailer)
Thêm các biến SMTP vào `backend/.env` (xem mẫu trong `backend/.env.example`):
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM=your_email@gmail.com
```
Nếu bỏ trống, hệ thống vẫn hoạt động bình thường và bỏ qua bước gửi email (`emailStatus: "disabled"`).

### 5. Hướng dẫn Deploy nhanh (Render + MongoDB Atlas + Vercel)
- **MongoDB Atlas:** Tạo cluster miễn phí, lấy chuỗi `MONGO_URI` và cho phép truy cập mạng từ Render.
- **Backend (Render):** Dùng file blueprint [render.yaml](render.yaml) (hoặc tạo Web Service với Root Directory `backend`, Build `npm install`, Start `npm start`, Health Check `/api/health`). Điền biến môi trường `MONGO_URI`, `CLIENT_URL` (có thể truyền nhiều URL cách nhau dấu phẩy), và các biến `SMTP_*` nếu bật email.
- **Frontend (Vercel):** Tạo project trỏ Root Directory `frontend`, biến môi trường `VITE_API_URL=https://<your-backend>.onrender.com/api`. File [frontend/vercel.json](frontend/vercel.json) đã cấu hình rewrite SPA cho React Router.

## Tài khoản & dữ liệu mẫu (sau khi chạy `npm run seed`)

- **Cổng Ứng viên (Public):** `http://localhost:5173`
  - Tra cứu hồ sơ mẫu tại `http://localhost:5173/track`:
    - `APP-2026-0001` / `binh.tran@example.com` *(đang ở vòng Phỏng vấn, có lịch hẹn sắp tới)*
    - `APP-2026-0002` / `tu.le@example.com` *(vòng Đề nghị nhận việc)*
    - `APP-2026-0003` / `duc.pham@example.com` *(vòng Mới nộp)*
    - `APP-2026-0004` / `anh.nguyen@example.com` *(đã nhận việc, có Checklist Onboarding)*
    - `APP-2026-0005` / `bao.vo@example.com` *(đã từ chối)*
- **Cổng Quản trị HR:** `http://localhost:5173/admin/login`
  - **Email:** `hr@company.com`
  - **Mật khẩu:** `123456`
- *(Lưu ý: năm trong mã tra cứu mẫu tự động theo năm hiện tại khi chạy `npm run seed`.)*

## Danh sách RESTful API Endpoints

- **Auth (JWT):**
  - `POST /api/auth/login` — Đăng nhập HR, trả về JWT token và thông tin user
  - `GET /api/auth/me` — Kiểm tra token hiện tại
- **Jobs:**
  - `GET /api/jobs` — Danh sách tin tuyển dụng đang mở (lọc theo `q`, `department`)
  - `GET /api/jobs/admin/all` — Toàn bộ tin tuyển dụng kèm số lượng hồ sơ (HR)
  - `GET /api/jobs/:id` — Chi tiết tin tuyển dụng
  - `POST /api/jobs` — Tạo tin mới (HR)
  - `PATCH /api/jobs/:id` — Cập nhật tin / đóng-mở trạng thái (HR)
  - `DELETE /api/jobs/:id` — Xóa tin chưa có hồ sơ ứng tuyển (HR)
- **Applications:**
  - `POST /api/applications` — Ứng viên nộp hồ sơ + upload CV PDF (`multipart/form-data`, trường `cv`, tối đa 5MB), trả về `trackingCode`
  - `GET /api/applications/track?code=...&email=...` — Tra cứu công khai trạng thái hồ sơ, lịch phỏng vấn và checklist nhận việc
  - `GET /api/applications` — Danh sách hồ sơ ứng viên (HR, lọc theo `jobId`, `stage`, `q`)
  - `GET /api/applications/:id` — Chi tiết hồ sơ (HR)
  - `PATCH /api/applications/:id/stage` — Chuyển vòng tuyển dụng (`applied` → `interview` → `offer` → `hired` / `rejected`), ghi lịch sử và tự sinh `onboardingTasks` khi sang `hired`
  - `PATCH /api/applications/:id/interview` — Lưu lịch phỏng vấn, người phỏng vấn, điểm (0–10) và nhận xét nội bộ
  - `PATCH /api/applications/:id/onboarding/:taskId` — Cập nhật trạng thái hoàn thành từng đầu việc onboarding
- **Dashboard:**
  - `GET /api/dashboard/summary` — Thống kê tổng quan bằng MongoDB Aggregation (`openJobs`, `closedJobs`, `totalApplications`, `stageCounts`, `applicationsByJob`, `onboardingStats`, `recentApplications`, `upcomingInterviews`)
- **Static files:**
  - `GET /uploads/:filename` — Xem/tải file CV PDF đã nộp (có header `X-Content-Type-Options: nosniff`)

---

## Lịch sử thay đổi (Changelog)

### [1.1.0] — 2026-12-24 (Hoàn thiện tính năng nâng cao Tuần 3 & cấu hình Deploy)

#### Added (Thêm mới)
- **Email thông báo tự động (`nodemailer` — `backend/src/utils/mailer.js`):**
  - Tự động gửi email xác nhận kèm `trackingCode` khi ứng viên nộp CV (`POST /api/applications`).
  - Cho phép HR tùy chọn gửi email khi chuyển vòng tuyển dụng (`PATCH /api/applications/:id/stage`) và khi đặt/cập nhật lịch phỏng vấn (`PATCH /api/applications/:id/interview`) thông qua checkbox `notifyCandidate`.
  - Hoạt động an toàn khi chưa cấu hình SMTP (trả `emailStatus: "disabled"`, không làm lỗi thao tác lưu dữ liệu).
  - Escape toàn bộ nội dung động trong HTML email để tránh chèn mã HTML.
  - Hiển thị trạng thái cấu hình SMTP trên Dashboard HR (`emailEnabled` trong `GET /api/dashboard/summary`).
- **Biểu đồ trực quan cho Dashboard HR (`recharts`):**
  - Biểu đồ tròn (**Pie/Donut Chart**) tỷ lệ hồ sơ theo từng vòng tuyển dụng.
  - Biểu đồ cột (**Bar Chart**) số lượng hồ sơ theo từng vị trí tuyển dụng.
- **Cấu hình triển khai (Deploy):**
  - Thêm [render.yaml](render.yaml) cho Backend trên Render.
  - Thêm [frontend/vercel.json](frontend/vercel.json) cấu hình SPA rewrite cho Frontend trên Vercel.
  - Cập nhật `backend/.env.example` bổ sung các biến `SMTP_*`.

#### Changed (Cải thiện)
- `backend/src/server.js`: Hỗ trợ `CLIENT_URL` gồm nhiều origin cách nhau dấu phẩy trong cấu hình CORS và chỉ in stack trace log đối với lỗi 5xx.
- `frontend/src/pages/admin/AdminApplicationsPage.jsx`: Thêm checkbox gửi email thông báo khi chuyển vòng/lưu lịch phỏng vấn và hiển thị trạng thái gửi email trong toast.
- `frontend/src/pages/public/JobDetailPage.jsx`: Hiển thị ghi chú đã gửi email xác nhận khi `emailStatus === "sent"`.

---

### [1.0.0] — 2026-12-24 (Hoàn thiện Tuần 2 & Tuần 3 — MVP hoàn chỉnh)

#### Added (Thêm mới)
- **Backend — Upload CV & Quản lý Hồ sơ (`backend/src/middleware/upload.js`, `backend/src/routes/applications.js`):**
  - Cài đặt `multer` lưu file CV PDF vào `backend/uploads/` (giới hạn 5MB, kiểm tra phần mở rộng `.pdf`, MIME type và chữ ký magic bytes `%PDF`).
  - Tự động dọn file tạm nếu dữ liệu form không hợp lệ hoặc tin tuyển dụng đã đóng.
  - Tự động sinh mã tra cứu `trackingCode` theo định dạng `APP-YYYY-XXXX` (có cơ chế retry chống trùng khóa).
  - Đầy đủ API cho Ứng viên (`POST /api/applications`, `GET /api/applications/track`) và HR (`GET /api/applications`, `GET /api/applications/:id`, `PATCH /:id/stage`, `PATCH /:id/interview`, `PATCH /:id/onboarding/:taskId`).
  - Tự động khởi tạo 4 đầu việc **Checklist Onboarding** mặc định khi chuyển hồ sơ sang `hired`.
  - Expose tĩnh thư mục `/uploads` và bổ sung `backend/uploads/.gitkeep`.
- **Backend — Dashboard Aggregation (`backend/src/routes/dashboard.js`):**
  - Thêm API `GET /api/dashboard/summary` dùng MongoDB `aggregate()` thống kê tin tuyển dụng, số hồ sơ theo vòng, số hồ sơ theo vị trí, tiến độ onboarding, hồ sơ mới nhất và lịch phỏng vấn sắp tới.
- **Backend — Tiện ích an toàn (`backend/src/utils/escapeRegex.js`):**
  - Escape ký tự đặc biệt trong từ khóa tìm kiếm regex.
- **Frontend — Hằng số & tiện ích dùng chung (`frontend/src/constants/stages.js`):**
  - Định nghĩa thống nhất nhãn tiếng Việt, màu sắc (Chakra UI & Ant Design) cho các vòng tuyển dụng và hàm định dạng ngày giờ `vi-VN`.
- **Frontend — Cổng Ứng viên (Chakra UI):**
  - Tích hợp **Form nộp hồ sơ trực tuyến kèm upload CV PDF** ngay tại `JobDetailPage`, validate loại file/dung lượng, hiển thị Modal thành công kèm nút sao chép `trackingCode` và chuyển nhanh sang trang tra cứu.
  - Thêm trang **Tra cứu trạng thái hồ sơ** (`/track` — `TrackApplicationPage`) sử dụng `Stepper` hiển thị tiến trình, thông tin lịch phỏng vấn (ẩn điểm/nhận xét nội bộ), checklist onboarding khi `hired` và lịch sử cập nhật.
  - Bổ sung liên kết "Tra cứu hồ sơ" trên thanh điều hướng `PublicLayout`.
- **Frontend — Cổng Quản trị HR (Ant Design):**
  - Thêm trang **Dashboard Tổng quan** (`/admin/dashboard` — `DashboardPage`) với thẻ `Statistic`, biểu đồ tiến độ phân bổ theo vòng, bảng hồ sơ theo vị trí, danh sách hồ sơ mới nhất và lịch phỏng vấn sắp tới.
  - Thêm trang **Quản lý Hồ sơ ứng viên** (`/admin/applications` — `AdminApplicationsPage`) có Tab lọc theo vòng, lọc theo vị trí/từ khóa, link mở CV PDF và `Drawer` chi tiết gồm: chuyển vòng kèm ghi chú, đặt lịch phỏng vấn & chấm điểm/nhận xét, tick Checklist Onboarding và `Timeline` lịch sử chuyển vòng.
  - Cập nhật `AdminLayout` thêm menu "Tổng quan" và "Hồ sơ ứng viên", chuyển trang mặc định sau đăng nhập sang `/admin/dashboard`.
- **Dữ liệu mẫu (`backend/src/seed.js`):**
  - Bổ sung tạo file PDF mẫu hợp lệ trong `backend/uploads/`, 1 tin tuyển dụng đã đóng và 5 hồ sơ ứng tuyển mẫu trải đủ cả 5 trạng thái (`applied`, `interview`, `offer`, `hired`, `rejected`) để chạy demo ngay.

#### Changed & Fixed (Cải thiện & Sửa lỗi)
- `backend/src/routes/jobs.js`: Escape regex khi tìm kiếm (tìm theo tiêu đề, mô tả, phòng ban); chỉ cho phép cập nhật các trường hợp lệ (whitelist); trả kèm `applicationCount` ở `/admin/all`; chặn xóa tin đã có hồ sơ ứng tuyển (trả `409 Conflict` để tránh mồ côi dữ liệu).
- `backend/src/server.js`: Bổ sung xử lý lỗi tập trung cho `MulterError` (vượt quá 5MB, sai định dạng), `ValidationError` và `CastError`.
- `frontend/src/api/client.js`: Thêm Axios response interceptor tự động xóa token hết hạn/không hợp lệ và điều hướng về `/admin/login` khi gặp `401`.
- `frontend/src/pages/admin/AdminJobsPage.jsx`: Thêm trường hạn nộp (`deadline`), cột số lượng hồ sơ liên kết sang trang ứng viên, và xử lý lỗi khi đổi trạng thái/xóa tin.
- `frontend/src/pages/public/JobsPage.jsx`: Tự động lọc khi đổi phòng ban, hiển thị hạn nộp và thông báo lỗi khi gọi API thất bại.
- `frontend/src/layouts/AdminLayout.jsx`: An toàn hơn khi parse `ats_user` từ `localStorage`.

#### Removed (Đã xóa)
- Xóa `README.md` (trước đó còn xung đột merge Git) và hợp nhất toàn bộ mô tả dự án vào `CHANGELOG.md`.

---

### [0.1.0] — Khởi tạo (Hoàn thành Tuần 1)

#### Added
- Thiết lập cấu trúc dự án tách rời `backend/` (Express + Mongoose) và `frontend/` (React Vite + Chakra UI + Ant Design).
- Hoàn thiện 3 Mongoose Models: `User`, `Job`, `Application`.
- Xác thực HR bằng JWT (`POST /api/auth/login`, `GET /api/auth/me`) và middleware `requireAuth`.
- API & giao diện CRUD tin tuyển dụng cho HR và trang danh sách/chi tiết việc làm cho Ứng viên.
- Script `seed.js` khởi tạo tài khoản HR mặc định và 3 tin tuyển dụng đầu tiên.
