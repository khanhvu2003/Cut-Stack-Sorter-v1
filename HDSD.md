# PDF Sorter — Hướng dẫn ngắn

Các file chính
# HDSD ngắn — PDF Sorter (Windows)

Mục tiêu: cài và chạy ứng dụng trên máy Windows mới (ngắn gọn, dễ hiểu).

Yêu cầu trước khi cài
- Windows 10/11 (64-bit).
- Không cần cài Python hay Node để chạy bản cài (nếu bạn gửi file setup.exe hoặc Portable .exe đã đóng gói).

Nếu bạn build từ source thì cần:
- Node.js (LTS), npm
- Git (nếu clone repo)

Thư viện/công cụ cần trên máy mới (tóm tắt)
- Người dùng cuối (chỉ chạy app): KHÔNG cần cài thêm gì.
- Nhà phát triển (build/đóng gói trên máy):
	- Node.js LTS (kèm npm)
	- Git (nếu clone)
	- PowerShell (nên chạy Run as Administrator khi packaging)
	- (Tùy chọn) Python 3.x + PyInstaller nếu muốn tự build lại file helper .exe
	- Khuyến nghị bật Developer Mode (Settings → For developers) để tránh lỗi symlink khi electron-builder giải nén công cụ ký.

1) Chạy file cài (nếu bạn có setup.exe)
- Double-click `setup.exe` hoặc chạy từ PowerShell:

```powershell
& 'C:\path\to\setup.exe'
```
- Nếu Windows SmartScreen cảnh báo: chọn "More info" → "Run anyway".
- Sau cài sẽ có shortcut trên Desktop / Start menu (tùy cấu hình installer).

2) Chạy bản Portable (nếu bạn có <app>.exe không cần cài)
- Giải nén / copy file .exe vào thư mục mong muốn rồi chạy trực tiếp.

3) Quyền ghi tệp đầu ra
- Ứng dụng mặc định ghi file kết quả vào thư mục Documents của người dùng.
- Đảm bảo người dùng có quyền ghi vào thư mục đã chọn.

4) Nếu bạn muốn build/packaging trên máy (developer)
- Mở PowerShell (Run as Administrator recommended)
- Vào thư mục chứa repo (không dùng đường dẫn cứng trong script):

```powershell
# ở bất kỳ chỗ nào, gọi script path-agnostic đã có sẵn
& 'C:\Users\Khanh\Documents\V6_app\package-app.ps1'
# hoặc để build lại trước khi package
& 'C:\Users\Khanh\Documents\V6_app\package-app.ps1' -Build
```

Ghi chú:
- Packaging (electron-builder) có thể yêu cầu quyền Admin hoặc bật Developer Mode vì quá trình giải nén một số công cụ trên Windows cần quyền tạo symbolic links.
- Nếu packaging lỗi vì "A required privilege is not held by the client", hãy chạy PowerShell bằng quyền Administrator hoặc bật Developer Mode (Settings → For developers).

5) Vấn đề phổ biến & cách khắc phục nhanh
- SmartScreen: chọn "More info" → "Run anyway".
- Nếu chạy app báo thiếu Microsoft Visual C++ Redistributable: cài "Microsoft Visual C++ 2015–2022 Redistributable (x64)".
- Nếu file helper Python (sort_labels_pdf_v4_fixed.exe) báo lỗi ModuleNotFoundError: có thể file .exe bị tạo từ môi trường thiếu module; dùng bản setup.exe chính thức (đã kèm PyInstaller-built exe) sẽ tránh vấn đề này.
- Access is denied khi đóng gói (ví dụ d3dcompiler_47.dll): hãy đóng mọi cửa sổ app đang chạy, xóa thư mục `pdf-sorter\dist\win-unpacked`, rồi chạy lại packaging trong PowerShell Admin hoặc khi Developer Mode đã bật.

6) Gỡ cài
- Vào Settings → Apps → tìm tên ứng dụng → Uninstall.

7) Liên hệ / debug nhanh (nếu còn lỗi)
- Ghi lại lỗi hiển thị (screenshot hoặc copy text), gửi kèm log stdout/stderr nếu có.

---
Ghi chú cho người phát triển: nếu bạn sửa `dist/index.html` thủ công và muốn giữ thay đổi khi đóng gói, dùng script `package-app.ps1` không kèm -Build hoặc chạy:

```powershell
npm run package:skip-build --prefix 'C:\path\to\pdf-sorter'
```

Kết thúc.
