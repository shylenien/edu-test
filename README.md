# EduClass — Hệ thống Quản lý Lớp học (PostgreSQL + Auth0 SSO + Vercel)

Hệ thống quản lý lớp học vận hành theo mô hình **Viewer (chỉ đọc công khai)** / **Admin (đăng nhập SSO qua Auth0)** tương tự WordPress, sẵn sàng deploy 24/7 lên **Vercel**.

## 1. Tính năng chính
- **Public Viewer (`/`):** Xem danh sách lớp, học sinh (`Họ tên`, `Năm sinh`, `Nơi sinh`, `Giới tính`, `Điểm tổng kết`, `Xếp loại`, `Ghi chú`), bộ lọc và tài liệu Google Drive. Hỗ trợ ẩn `Năm sinh` và `Nơi sinh` đối với người xem chưa đăng nhập.
- **Admin Portal (`/admin`):**
  - Quản lý lớp học, học sinh & tự động tính xếp loại theo điểm tổng kết (cho phép chỉnh tay và tùy chỉnh ngưỡng điểm).
  - Điểm danh theo buổi học.
  - Quản lý tài liệu lớp học bằng link **Google Drive** (bật/tắt công khai cho Viewer).
  - Import / Export danh sách học sinh ra file Excel (`.xlsx`).

## 2. Cấu hình Auth0 (Miễn phí)
1. Tạo tài khoản tại [auth0.com](https://auth0.com) $\rightarrow$ **Applications** $\rightarrow$ **Create Application** (chọn **Regular Web Applications**).
2. Lấy 3 thông số trong tab **Settings**:
   - `Domain` $\rightarrow$ điền `AUTH_AUTH0_ISSUER="https://<DOMAIN>"`
   - `Client ID` $\rightarrow$ điền `AUTH_AUTH0_ID`
   - `Client Secret` $\rightarrow$ điền `AUTH_AUTH0_SECRET`
3. Trong phần **Application URIs** của Auth0 điền:
   - **Allowed Callback URLs:** `http://localhost:3000/api/auth/callback/auth0, https://<ten-app>.vercel.app/api/auth/callback/auth0`
   - **Allowed Logout URLs:** `http://localhost:3000, https://<ten-app>.vercel.app`
4. **Phân quyền Role `admin` trên Auth0:**
   - Vào **User Management $\rightarrow$ Roles** $\rightarrow$ tạo role tên `admin` và gán cho tài khoản quản trị viên.
   - Vào **Actions $\rightarrow$ Library $\rightarrow$ Create Action (Build from scratch)**, chọn trigger **Login / Post Login**, dán đoạn code sau rồi **Deploy** và kéo vào **Flows $\rightarrow$ Login**:
   ```javascript
   exports.onExecutePostLogin = async (event, api) => {
     const roles = event.authorization?.roles || [];
     api.idToken.setCustomClaim("https://educlass/roles", roles);
   };
   ```

## 3. Deploy lên Vercel + PostgreSQL (Neon / Supabase)
1. Tạo 1 database PostgreSQL miễn phí trên [neon.tech](https://neon.tech) hoặc [supabase.com](https://supabase.com) và lấy chuỗi `DATABASE_URL`.
2. Đẩy code lên **GitHub** rồi Import vào **Vercel**.
3. Khai báo các biến môi trường trong Vercel:
   - `DATABASE_URL`
   - `AUTH_SECRET` (chuỗi ngẫu nhiên >= 32 ký tự)
   - `AUTH_AUTH0_ID`
   - `AUTH_AUTH0_SECRET`
   - `AUTH_AUTH0_ISSUER`
4. Chạy `npx prisma db push` và `npm run db:seed` (từ máy local trỏ tới `DATABASE_URL` cloud) để khởi tạo bảng và dữ liệu mẫu.
