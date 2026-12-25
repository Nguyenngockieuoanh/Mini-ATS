# ĐỀ CƯƠNG & KẾ HOẠCH THỰC HIỆN ĐỒ ÁN HỌC KỲ DOANH NGHIỆP (PHIÊN BẢN 3 TUẦN)

## 1. Thông tin chung
- **Tên đề tài (Tiếng Việt):** Xây dựng hệ thống quản lý quy trình tuyển dụng cho doanh nghiệp vừa và nhỏ (Mini ATS)
- **Tên đề tài (Tiếng Anh):** Building a Recruitment Pipeline Management System (Mini ATS) for SMEs
- **Quy mô thực hiện:** 01 sinh viên (cá nhân)
- **Thời gian thực hiện:** 03 tuần (21 ngày)
- **Kiến trúc:** Tách rời Frontend & Backend (Client–Server RESTful API)
  - **Frontend:** React.js (Vite), Ant Design / Chakra UI, React Router, Axios
  - **Backend:** Node.js, Express.js, MongoDB (Mongoose), JWT

> **Lưu ý chiến lược cho mốc 3 tuần:** Để kịp hoàn thiện sản phẩm tách rời Frontend + Backend trong 21 ngày, hệ thống tập trung vào **MVP (Minimum Viable Product)** với **2 nhóm người dùng** (Ứng viên Public & HR) và **3 Collection MongoDB** gọn nhẹ, tận dụng tối đa các component có sẵn của thư viện UI (Table, Form, Modal, Steps, Upload) thay vì tự code CSS từ đầu.

---

## 2. Lý do chọn đề tài & Mục tiêu
Tại các doanh nghiệp vừa và nhỏ (SMEs), việc nhận CV qua email và theo dõi ứng viên bằng file Excel rất dễ gây thất lạc hồ sơ và khó nắm tiến độ tuyển dụng.

**Mục tiêu trong 3 tuần:**
- Số hóa luồng tuyển dụng cốt lõi: Đăng tin tuyển dụng $\rightarrow$ Ứng viên nộp CV $\rightarrow$ HR xử lý qua các vòng $\rightarrow$ Checklist nhận việc cơ bản.
- Cho phép ứng viên tự tra cứu trạng thái hồ sơ qua mã tra cứu (`trackingCode`) mà không cần tạo tài khoản.
- Cung cấp số liệu thống kê nhanh số lượng hồ sơ theo từng giai đoạn cho HR.

---

## 3. Phạm vi dự án (Tinh gọn cho 3 tuần)

### Trong phạm vi (Phải làm xong)
1. **Ứng viên (Public — không cần đăng nhập):**
   - Xem danh sách tin tuyển dụng đang mở, tìm kiếm theo từ khóa/phòng ban.
   - Xem chi tiết tin tuyển dụng và nộp hồ sơ trực tuyến kèm upload file **CV (PDF)**.
   - Nhận **mã tra cứu hồ sơ** (`trackingCode`) ngay sau khi nộp thành công.
   - Tra cứu trạng thái hồ sơ và lịch phỏng vấn bằng `trackingCode` + email (hiển thị tiến trình trực quan).
2. **Nhân sự / Quản lý (HR — 1 vai trò đăng nhập chung):**
   - Đăng nhập / đăng xuất vào trang quản trị (xác thực bằng JWT).
   - Thêm, sửa, đóng/mở tin tuyển dụng.
   - Xem danh sách hồ sơ ứng viên dạng bảng, lọc theo tin tuyển dụng hoặc trạng thái.
   - Chuyển trạng thái hồ sơ theo luồng:
     `applied` (Mới nộp) $\rightarrow$ `interview` (Phỏng vấn) $\rightarrow$ `offer` (Đề nghị) $\rightarrow$ `hired` (Nhận việc) / `rejected` (Từ chối).
   - Thêm thông tin lịch phỏng vấn & ghi chú đánh giá ngay trên chi tiết hồ sơ.
   - Khi chuyển ứng viên sang `hired`, tự động khởi tạo **Checklist Onboarding** mặc định (3–5 đầu việc) và cho phép tick hoàn thành.
   - Xem Dashboard thống kê nhanh (tổng tin đang mở, tổng CV, số CV theo từng trạng thái).

### Cắt giảm để kịp tiến độ 3 tuần (Không làm)
- Không tách thêm vai trò Interviewer và Admin phức tạp (chỉ dùng 1 nhóm tài khoản nội bộ HR/Admin).
- Không kéo-thả Kanban phức tạp (dùng `Table` + nút/dropdown chuyển trạng thái và tab lọc theo vòng).
- Không làm hệ thống chat, không tích hợp sàn tuyển dụng bên ngoài, không dùng AI lọc CV.

---

## 4. Thiết kế cơ sở dữ liệu MongoDB (3 Collections tinh gọn)

### 4.1. Collection `users` (Tài khoản HR)
```json
{
  "_id": "ObjectId",
  "fullName": "Nguyễn Thị A",
  "email": "hr@company.com",
  "passwordHash": "string",
  "role": "hr",
  "createdAt": "Date"
}
```

### 4.2. Collection `jobs` (Tin tuyển dụng)
```json
{
  "_id": "ObjectId",
  "title": "Backend Node.js Developer",
  "department": "Engineering",
  "level": "Fresher | Junior | Middle",
  "salaryRange": "12 - 18 triệu",
  "description": "string",
  "requirements": "string",
  "status": "open | closed",
  "deadline": "Date",
  "createdBy": "ObjectId (ref: users)",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### 4.3. Collection `applications` (Hồ sơ ứng tuyển — Nhúng phỏng vấn & onboarding)
```json
{
  "_id": "ObjectId",
  "jobId": "ObjectId (ref: jobs)",
  "trackingCode": "APP-2026-0001",
  "candidate": {
    "fullName": "Trần Văn B",
    "email": "ungvien@gmail.com",
    "phone": "0901234567",
    "cvUrl": "/uploads/cv-123456.pdf",
    "note": "string"
  },
  "currentStage": "applied | interview | offer | hired | rejected",
  "interview": {
    "scheduledAt": "Date | null",
    "locationOrLink": "string",
    "interviewerName": "string",
    "score": "Number | null",
    "feedback": "string"
  },
  "onboardingTasks": [
    {
      "title": "Ký hợp đồng thử việc",
      "isDone": false
    },
    {
      "title": "Cấp email công ty & tài khoản nội bộ",
      "isDone": false
    },
    {
      "title": "Bàn giao thiết bị làm việc",
      "isDone": false
    }
  ],
  "stageHistory": [
    {
      "stage": "applied",
      "changedAt": "Date",
      "note": "Ứng viên nộp hồ sơ"
    }
  ],
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

---

## 5. Danh sách API Endpoints cốt lõi (RESTful API)

- **Auth (JWT):**
  - `POST /api/auth/login` — Đăng nhập HR, trả về JWT token + thông tin user
  - `GET /api/auth/me` — Kiểm tra token hiện tại
- **Jobs:**
  - `GET /api/jobs` — Lấy danh sách tin tuyển dụng (Public lọc tin `open`; HR xem tất cả)
  - `GET /api/jobs/:id` — Chi tiết tin tuyển dụng
  - `POST /api/jobs` — Tạo tin mới (HR)
  - `PATCH /api/jobs/:id` — Cập nhật tin / đóng-mở trạng thái (HR)
  - `DELETE /api/jobs/:id` — Xóa tin (HR)
- **Applications:**
  - `POST /api/applications` — Ứng viên nộp hồ sơ + upload file CV PDF (`multipart/form-data`)
  - `GET /api/applications/track?code=...&email=...` — Tra cứu trạng thái hồ sơ công khai
  - `GET /api/applications` — Danh sách ứng viên cho HR (lọc theo `jobId`, `stage`, từ khóa)
  - `GET /api/applications/:id` — Chi tiết hồ sơ (HR)
  - `PATCH /api/applications/:id/stage` — Chuyển vòng tuyển dụng (tự sinh `onboardingTasks` mặc định khi chuyển sang `hired`)
  - `PATCH /api/applications/:id/interview` — Lưu lịch phỏng vấn & điểm/nhận xét
  - `PATCH /api/applications/:id/onboarding/:taskId` — Tick hoàn thành đầu việc onboarding
- **Dashboard:**
  - `GET /api/dashboard/summary` — Thống kê tổng quan bằng MongoDB Aggregation

---

## 6. Công nghệ đề xuất (React.js + Node.js + MongoDB)

### Frontend (`frontend/`)
- **Core:** React.js (khởi tạo bằng `Vite`), `react-router-dom`, `axios`
- **UI Library:** **Ant Design (`antd`)** và/hoặc **Chakra UI (`@chakra-ui/react`)**
  - *Khuyến nghị thực tế:* Nên chọn **1 thư viện chính** (ưu tiên **Ant Design**) để có sẵn `Table`, `Form`, `Modal`, `Upload`, `Steps`, `Tag`, `Statistic` và tránh xung đột CSS Reset khi thời gian chỉ có 3 tuần. Nếu dùng cả 2, chỉ nên dùng tách biệt (ví dụ Chakra UI cho trang Public của Ứng viên, Ant Design cho trang Admin HR, và tắt Preflight/CSS reset xung đột).

### Backend (`backend/`)
- **Core:** Node.js, Express.js, Mongoose
- **Database:** MongoDB Atlas (Cloud miễn phí)
- **Xác thực & Bảo mật:** `jsonwebtoken` (JWT), `bcryptjs`, `cors`, `dotenv`
- **Upload CV:** `multer` (lưu file PDF vào thư mục `uploads/`, giới hạn 5MB, expose tĩnh qua `/uploads`)
- **Email (Tính năng cộng thêm ở Tuần 3):** `nodemailer`

### Triển khai (Deploy)
- **Backend:** Render (Web Service miễn phí) + MongoDB Atlas
- **Frontend:** Vercel hoặc Netlify

---

## 7. Kế hoạch thực hiện chi tiết (21 ngày / 3 tuần)

| Thời gian | Mục tiêu chính | Công việc chi tiết | Kết quả bàn giao |
|---|---|---|---|
| **Tuần 1 (Ngày 1–7)** | Backend API nền tảng + Khung React & Jobs | - **Ngày 1–2:** Tạo 2 thư mục `backend/` và `frontend/`. Kết nối MongoDB Atlas, viết 3 Mongoose Models (`User`, `Job`, `Application`), tạo `seed.js` có sẵn tài khoản HR. Cấu hình `cors` và JWT Login API.<br>- **Ngày 3–4:** Viết API CRUD `jobs` (test bằng Postman/Thunder Client). Khởi tạo React Vite + React Router + Axios interceptor gắn token JWT.<br>- **Ngày 5–7:** Làm giao diện Đăng nhập HR, trang Quản lý Jobs (dùng `Table` + `Modal` của Ant Design) và Trang chủ danh sách việc làm cho ứng viên. | Đăng nhập JWT hoạt động; HR tạo/sửa/đóng được Job từ React gọi API Node.js; trang chủ hiện danh sách việc làm. |
| **Tuần 2 (Ngày 8–14)** | Nộp CV PDF & Quy trình duyệt hồ sơ | - **Ngày 8–10:** Backend cài `multer` xử lý upload PDF + API `POST /applications` sinh `trackingCode`. Frontend làm trang Chi tiết Job + Form nộp CV (hiện modal báo thành công kèm mã tra cứu).<br>- **Ngày 11–12:** Backend viết API danh sách/chi tiết `applications`. Frontend làm trang Quản lý Ứng viên cho HR (lọc theo Job/Stage, click xem/tải CV PDF).<br>- **Ngày 13–14:** Backend & Frontend làm chức năng chuyển vòng tuyển dụng (`stageHistory`) và form cập nhật lịch phỏng vấn, điểm/nhận xét. | Hoàn chỉnh luồng ứng viên nộp CV trên React và HR duyệt hồ sơ, đặt lịch phỏng vấn qua API. |
| **Tuần 3 (Ngày 15–21)** | Tra cứu, Onboarding, Dashboard & Báo cáo | - **Ngày 15–16:** Làm trang Tra cứu công khai `/track` (dùng component `Steps` hiển thị tiến trình vòng tuyển dụng). Bổ sung checklist Onboarding khi hồ sơ chuyển sang `hired`.<br>- **Ngày 17–18:** Viết API `/api/dashboard/summary` dùng MongoDB `aggregate()` và hiển thị thẻ thống kê/biểu đồ trên Dashboard HR. *(Thêm `nodemailer` nếu còn thời gian)*.<br>- **Ngày 19–20:** Tạo dữ liệu mẫu (seed), kiểm tra các case lỗi (upload sai file, token hết hạn, sai mã tra cứu). Deploy Backend lên Render và Frontend lên Vercel.<br>- **Ngày 21:** Chụp ảnh giao diện, hoàn thiện báo cáo Học kỳ doanh nghiệp và chạy thử kịch bản demo 5 phút. | Website React + Node.js + MongoDB chạy online ổn định + Báo cáo hoàn chỉnh. |
