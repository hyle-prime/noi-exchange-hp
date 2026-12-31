# Nối cho HP qua GitHub

Kho riêng tư dành cho máy HP và máy phát hành. Dùng GitHub CLI đã đăng nhập trên từng máy. Máy HP cần quyền ghi vào Releases. Không gửi token, mật khẩu, khóa riêng, SID hay tệp của phiên qua chat, Git hoặc thư mục đồng bộ.

## Cách kết nối

Cài GitHub CLI từ GitHub CLI chính thức nếu thiếu. Kiểm tra gh auth status trên máy, giữ kín thông tin đăng nhập. Khi cần hãy dùng gh auth login --hostname github.com --web trên máy đó. Tải kho bằng gh repo clone hyle-prime/noi-exchange-hp trong thư mục mới, kiểm tra commit và mã SHA-256 nhận riêng trước khi chạy. Dùng tài khoản Windows thông thường, Node.js 24 x64 trong Program Files. Giữ nguyên C:\AutomationBundle ở main b1a032d. Gói Target có SHA-256 b1ebee7b030159a81ea858bad313aa8f162f13140a8ff16769c5f3569e8a5f37.

Hai bên dùng thư mục cục bộ riêng. Công cụ chỉ dùng GitHub Releases để chuyển khóa công khai ghép cặp và các tệp được mã hóa theo phiên. Tên tệp, dung lượng, thời điểm và tài khoản tải lên hiển thị với người có quyền đọc repo. Giữ repo riêng tư. Không chép bộ Issuer vào đây. Không dùng thư mục chung hoặc mở cổng mạng.

## Kiểm thử

Chạy node --test test-relay.cjs để thử với dữ liệu giả. Chạy node cai-noi.cjs --check-package để xác minh bộ cài. Máy HP cần qua bước node cai-noi.cjs --check trước khi ghép cặp. Chưa chạy thử với máy thật.
