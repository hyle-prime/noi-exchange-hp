# Nối cho HP qua GitHub

Kho riêng tư dành cho máy HP và máy phát hành. Dùng GitHub CLI đã đăng nhập trên từng máy. Máy HP cần quyền ghi vào Releases. Không gửi token, mật khẩu, khóa riêng, SID hay tệp của phiên qua chat, Git hoặc thư mục đồng bộ.

## Cách kết nối

Cài GitHub CLI từ GitHub CLI chính thức nếu thiếu. Kiểm tra gh auth status trên máy, giữ kín thông tin đăng nhập. Khi cần hãy dùng gh auth login --hostname github.com --web trên máy đó. Tải kho bằng gh repo clone hyle-prime/noi-exchange-hp trong thư mục mới, kiểm tra commit và mã SHA-256 nhận riêng trước khi chạy. Dùng tài khoản Windows thông thường, Node.js 24 x64 trong Program Files. Giữ nguyên C:\AutomationBundle ở main b1a032d. Gói Target có SHA-256 b1ebee7b030159a81ea858bad313aa8f162f13140a8ff16769c5f3569e8a5f37.

Hai bên dùng thư mục cục bộ riêng. Công cụ chỉ dùng GitHub Releases để chuyển khóa công khai ghép cặp và các tệp được mã hóa theo phiên. Tên tệp, dung lượng, thời điểm và tài khoản tải lên hiển thị với người có quyền đọc repo. Giữ repo riêng tư. Không chép bộ Issuer vào đây. Không dùng thư mục chung hoặc mở cổng mạng.

## Kiểm thử

Chạy node --test test-relay.cjs để thử với dữ liệu giả. Chạy node cai-noi.cjs --check-package để xác minh bộ cài. Máy HP cần qua bước node cai-noi.cjs --check trước khi ghép cặp. Chưa chạy thử với máy thật.

## Phiên thật

1. Dùng cửa sổ PowerShell tương tác trên từng máy. Kiểm tra node relay.cjs check <tag>. Chỉ dùng tag hp- mới, trống, do người phát hành cung cấp. Giữ cả hai cửa sổ mở. Không chạy đồng thời hai bản trên một máy.
2. Trên HP, chạy node relay.cjs hp <tag> <SHA256-relay.cjs>. Gửi HP_PAIR_SHA256 bên ngoài GitHub cho máy phát hành. Không chép riêng tệp khóa. Thời gian chờ là một giờ cho mỗi tệp.
3. Máy phát hành chạy node relay.cjs issuer <tag> <HP_PAIR_SHA256> "<thư mục Issuer tuyệt đối>" với GitHub CLI trong PATH hoặc NOI_GH trỏ tới gh.exe chính thức. Gửi ISSUER_PAIR_SHA256 và mã phiên qua kênh độc lập cho HP. HP chỉ nhập mã băm đã nhận từ người phát hành. Nếu không khớp, dừng.
4. Bước 3 về thư mục chia sẻ trong HUONG-DAN.md chỉ dành cho cài trực tiếp. Khi dùng relay, mỗi bên tự tạo thư mục riêng trên máy. Giữ nguyên bước 4 và 5 của bộ cài gốc, đối chiếu mã phiên và yêu cầu, SHA-256 PowerShell, fingerprint công khai và mã tệp cuối. Chỉ chủ máy xác nhận gửi thông tin Windows và tạo danh tính. Không tự động trả lời YES. Xác nhận hộp thoại trong 10 phút kể từ khi phát hành consent.
5. Sau INSTALL_VERIFIED và RELAY_COMPLETE kiểm tra runtime theo HUONG-DAN.md. Nếu bị gián đoạn thì giữ trạng thái, không chạy lại. Khóa ghép cặp và khóa ký phiên chỉ ở RAM. Sau khi cả hai bên kiểm tra xong, người quản lý kho có thể xóa release của đúng phiên theo chính sách lưu trữ. Không dùng lại tag cũ.

Các kiểm thử tự động chỉ dùng dữ liệu giả, chưa chứng minh cài đặt hoặc bắt tay trên HP. Không chạy batch hoặc tài khoản thật.
