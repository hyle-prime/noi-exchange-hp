# Nối cho HP qua GitHub

Tải kho công khai bằng Git trong thư mục mới. Không cần đăng nhập để tải hoặc kiểm tra. Dùng Node.js 24 x64 trên Windows, Git, Windows PowerShell 5.1 và tar của Windows. Giữ nguyên C:\AutomationBundle ở main b1a032d và bản v16.

~~~powershell
git clone https://github.com/hyle-prime/noi-exchange-hp.git
cd noi-exchange-hp
node cai-noi.cjs --check-package
node cai-noi.cjs --check
~~~

Đối chiếu commit với máy phát hành trước khi chạy. SHA-256 của Noi-Target.zip là b1ebee7b030159a81ea858bad313aa8f162f13140a8ff16769c5f3569e8a5f37. Chạy node --test test-relay.cjs để thử với dữ liệu giả.

## Ghép cặp

GitHub yêu cầu tài khoản có quyền ghi để tải lên Releases. Cả hai máy cần GitHub CLI đăng nhập khi ghép cặp. Nếu cần, dùng gh auth login --hostname github.com --web ngay trên máy đó. Không gửi mật khẩu hoặc token cho người khác.

Mọi người đều có thể thấy khóa ghép cặp công khai, tên tệp, thời điểm, dung lượng, tài khoản tải lên và tải bản mã. Công cụ mã hóa dữ liệu phiên trước khi tải lên. Khóa riêng ở trên máy. Không tải lên tệp gốc, thư mục phiên, thông tin tài khoản Windows, SID, vault hay bộ Issuer. Không dùng thư mục đồng bộ. Dùng tag mới trống được cấp cho đúng phiên và đối chiếu các mã qua kênh độc lập.

## Phiên thật

1. Dùng cửa sổ PowerShell tương tác trên từng máy. Kiểm tra node relay.cjs check <tag>. Chỉ dùng tag hp- mới, trống, do người phát hành cung cấp. Giữ cả hai cửa sổ mở. Không chạy đồng thời hai bản trên một máy.
2. Trên HP, chạy node relay.cjs hp <tag> <SHA256-relay.cjs>. Gửi HP_PAIR_SHA256 bên ngoài GitHub cho máy phát hành. Không chép riêng tệp khóa. Thời gian chờ là một giờ cho mỗi tệp.
3. Máy phát hành chạy node relay.cjs issuer <tag> <HP_PAIR_SHA256> "<thư mục Issuer tuyệt đối>" với GitHub CLI trong PATH hoặc NOI_GH trỏ tới gh.exe chính thức. Gửi ISSUER_PAIR_SHA256 và mã phiên qua kênh độc lập cho HP. HP chỉ nhập mã băm đã nhận từ người phát hành. Nếu không khớp, dừng.
4. Bước 3 về thư mục chia sẻ trong HUONG-DAN.md chỉ dành cho cài trực tiếp. Khi dùng relay, mỗi bên tự tạo thư mục riêng trên máy. Giữ nguyên bước 4 và 5 của bộ cài gốc, đối chiếu mã phiên và yêu cầu, SHA-256 PowerShell, fingerprint công khai và mã tệp cuối. Chỉ chủ máy xác nhận gửi thông tin Windows và tạo danh tính. Không tự động trả lời YES. Xác nhận hộp thoại trong 10 phút kể từ khi phát hành consent.
5. Sau INSTALL_VERIFIED và RELAY_COMPLETE kiểm tra runtime theo HUONG-DAN.md. Nếu bị gián đoạn thì giữ trạng thái, không chạy lại. Khóa ghép cặp và khóa ký phiên chỉ ở RAM. Sau khi cả hai bên kiểm tra xong, người quản lý kho có thể xóa release của đúng phiên theo chính sách lưu trữ. Không dùng lại tag cũ.

Các kiểm thử tự động chỉ dùng dữ liệu giả, chưa chứng minh cài đặt hoặc bắt tay trên HP. Không chạy batch hoặc tài khoản thật.
