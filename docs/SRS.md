OmniPDF
TÀI LIỆU PHÂN TÍCH & ĐẶC TẢ YÊU CẦU PHẦN MỀM
Software Requirements Specification (SRS)
Web công cụ xử lý PDF & Chrome Extension (Manifest V3)

Phiên bản 1.0 • 25/12/2026
Vai trò biên soạn: Senior Business Analyst & Solution Architect
MỤC LỤC
GIỚI THIỆU TÀI LIỆU 1
Thông tin tài liệu 1
Thuật ngữ và viết tắt 1
Quy ước ưu tiên 1
PHẦN 1: TỔNG QUAN DỰ ÁN & PHẠM VI 1
1.1. Bối cảnh và vấn đề 1
1.2. Mục tiêu hệ thống 1
1.3. Đối tượng người dùng mục tiêu 1
1.4. Giá trị cốt lõi 1
1.5. Phạm vi: Web và Chrome Extension 1
1.6. Kiến trúc tổng thể Phase 1 1
1.7. Quyết định kiến trúc 1
1.8. Lộ trình Phase 2 (tính năng cần Backend) 1
1.9. Giả định, ràng buộc và rủi ro 1
PHẦN 2: XÁC ĐỊNH TÁC NHÂN (ACTORS) 1
PHẦN 3: SƠ ĐỒ USE CASE TỔNG QUÁT 1
3.1. Danh sách Use Case 1
3.2. Sơ đồ Use Case 1
3.3. Mã Mermaid 1
PHẦN 4: ĐẶC TẢ CHI TIẾT 4 USE CASE CỐT LÕI 1
4.1. UC-01: Nén dung lượng PDF 1
4.2. UC-02: Cắt / Tách trang PDF 1
4.3. UC-03: Chuyển đổi Ảnh sang PDF 1
4.4. UC-04: Chỉnh sửa PDF trực tuyến 1
PHẦN 5: YÊU CẦU PHI CHỨC NĂNG 1
5.1. Hiệu năng và quản lý bộ nhớ 1
5.2. Bảo mật và quyền riêng tư 1
5.3. SEO đa ngôn ngữ và Core Web Vitals 1
5.4. Tương thích, khả dụng và Manifest V3 1
5.5. Quy chuẩn Google AdSense 1
5.6. Độ tin cậy, bảo trì và kiểm thử 1
5.7. Đặc tả ngắn các Use Case phụ trợ 1
PHẦN 6: THIẾT KẾ HÌNH DUNG MÀN HÌNH (UI/UX WIREFRAME) 1
6.1. MH-1: Trang chủ (Home Page) 1
6.2. MH-2: Workspace chung (Nén, Cắt, Ảnh sang PDF) 1
6.3. MH-3: Trình chỉnh sửa PDF (PDF Editor Workspace) 1
6.4. MH-4: Xử lý và tải kết quả 1
6.5. MH-5: Popup Chrome Extension (380 x 500 px) 1
PHẦN 7: ĐỀ XUẤT CẤU TRÚC KỸ THUẬT MONOREPO 1
7.1. Công cụ quản lý 1
7.2. Cấu trúc thư mục 1
7.3. Thư viện theo tính năng 1
7.4. Hợp đồng giao tiếp của packages/core 1
7.5. Kế hoạch triển khai 1
7.6. Câu lệnh khởi tạo và gợi ý prompt cho Antigravity 1
7.7. Các điểm cần chủ dự án quyết định 1

GIỚI THIỆU TÀI LIỆU
Thông tin tài liệu
Mục Nội dung
Tên dự án OmniPDF (tên tạm)
Loại tài liệu Software Requirements Specification (SRS)
Phiên bản 1.0 – Bản dự thảo để rà soát
Ngày lập 25/12/2026
Phạm vi phát hành Giai đoạn 1 (Phase 1): Web và Chrome Extension, xử lý 100% client-side
Đối tượng đọc Chủ dự án, lập trình viên, kiểm thử viên, thiết kế UI/UX

Thuật ngữ và viết tắt
Thuật ngữ Giải thích
Client-side Xử lý diễn ra trên thiết bị của người dùng, trong trình duyệt
WASM (WebAssembly) Mã nhị phân chạy trong trình duyệt với tốc độ gần mã gốc
Web Worker Luồng chạy nền, giúp giao diện không bị đơ
OffscreenCanvas Canvas dùng được trong Worker
Object URL URL tạm trỏ tới Blob; phải revoke để giải phóng
MV3 Manifest V3, chuẩn hiện hành của Chrome Extension
UC / FR / NFR Use Case / Yêu cầu chức năng / Yêu cầu phi chức năng

Quy ước ưu tiên
Mức Ý nghĩa
Must Bắt buộc có ở bản phát hành đầu tiên
Should Nên có; có thể lùi một bản
Could Có thì tốt

PHẦN 1: TỔNG QUAN DỰ ÁN & PHẠM VI
1.1. Bối cảnh và vấn đề
Nhiều công cụ PDF trực tuyến yêu cầu tải tệp lên máy chủ, giới hạn lượt dùng hoặc dung lượng ở bản miễn phí, và chậm khi mạng yếu. Người dùng phải gửi hợp đồng, hồ sơ, giấy tờ cá nhân cho bên thứ ba. OmniPDF giải quyết bằng cách đưa toàn bộ việc xử lý về trình duyệt.
1.2. Mục tiêu hệ thống
Mã Mục tiêu Chỉ số đo (mục tiêu đề xuất)
G-01 Cung cấp 4 công cụ PDF lõi miễn phí, không cần đăng ký 4 công cụ hoạt động trên Web
G-02 Không đưa nội dung tệp ra khỏi thiết bị 0 request mạng chứa dữ liệu tệp
G-03 Phản hồi nhanh, không cold-start máy chủ LCP ≤ 2,5 giây; INP ≤ 200 ms
G-04 Tiếp cận thị trường quốc tế và Việt Nam 100% chuỗi giao diện có EN và VI
G-05 Chi phí máy chủ xử lý bằng 0 Chỉ dùng hosting tĩnh/CDN
G-06 Tạo doanh thu không làm hại trải nghiệm Không vi phạm chính sách AdSense và Chrome Web Store

1.3. Đối tượng người dùng mục tiêu
Nhóm Nhu cầu chính Đặc điểm
Sinh viên, học sinh Gộp ảnh bài tập, nén để nộp bài, ký biểu mẫu Hay dùng điện thoại, máy cấu hình thấp
Nhân viên văn phòng Cắt trang, nén gửi email, điền và ký Ưu tiên nhanh, dùng desktop
Freelancer, hộ kinh doanh Đóng gói ảnh chứng từ, chèn chữ ký Quan tâm riêng tư
Người dùng quốc tế Công cụ miễn phí, giao diện tiếng Anh Đến từ công cụ tìm kiếm

1.4. Giá trị cốt lõi
• Miễn phí: dùng đủ 4 công cụ, không tài khoản, không watermark.
• Tức thì: không chờ tải lên hay hàng đợi máy chủ; lần đầu vẫn cần tải mã và WASM.
• Không giới hạn số lượng ảnh: hệ thống không đặt trần nhân tạo; giới hạn thực tế phụ thuộc RAM và độ phân giải ảnh, phải được cảnh báo minh bạch.
• Bảo mật 100% client-side: nội dung, tên tệp và mật khẩu không được gửi đi đâu.
1.5. Phạm vi: Web và Chrome Extension
Chức năng Website Chrome Extension
Nén PDF Đầy đủ, 3 mức Có (tệp nhẹ, khuyến nghị ≤ 50 MB)
Cắt/Tách PDF Đầy đủ, thumbnail, ZIP Có, chọn khoảng trang (≤ 50 MB)
Ảnh sang PDF Đầy đủ, batch, sắp xếp, xoay Có, khuyến nghị ≤ 30 ảnh; nhiều hơn mở Web
Chỉnh sửa PDF Trình chỉnh sửa đầy đủ Không; điều hướng sang Web
Đổi ngôn ngữ EN/VI Có Có
Google AdSense Có, đúng chính sách KHÔNG
Donate Momo/QR, Buy Me a Coffee, PayPal Nút mở trang Donate
SEO Có Không áp dụng
Cài đặt Ngôn ngữ, giao diện Ngôn ngữ, mức nén mặc định, khổ giấy mặc định

Ngoài phạm vi Phase 1
• Chuyển đổi PDF ↔ Word/Excel/PowerPoint, OCR.
• Tài khoản, lưu trữ đám mây, đồng bộ, cộng tác.
• Sửa trực tiếp chữ có sẵn trong PDF.
• Chữ ký số có chứng thư. Chữ ký vẽ tay chỉ là hình ảnh, không thay thế chữ ký số.
1.6. Kiến trúc tổng thể Phase 1
[CDN hosting tĩnh] --(chỉ tải HTML, JS, WASM, font)--> [Trình duyệt]

[Trình duyệt - dữ liệu tệp không rời khỏi đây]
UI (React/Next.js hoặc trang Extension)
| postMessage (Transferable ArrayBuffer)
v
Web Workers ---> packages/core
| |-- pdf-lib : tạo, sửa, tách PDF
| |-- pdfjs-dist : đọc, render trang
| |-- qpdf-wasm : tối ưu cấu trúc, giải mã
| |-- jszip : đóng gói ZIP
v
Blob --> Object URL --> Tải xuống

Ba tầng logic: UI (hiển thị, nhận thao tác), điều phối (hàng đợi job, tiến trình, hủy) và core (hàm thuần xử lý PDF, không phụ thuộc React, dùng chung cho Web và Extension).
1.7. Quyết định kiến trúc
Quyết định Lý do Đánh đổi
100% client-side Riêng tư, chi phí thấp Bị giới hạn bởi RAM thiết bị
Next.js static export HTML dựng sẵn tốt cho SEO Không dùng middleware/SSR; chọn ngôn ngữ ở client
WASM đơn luồng Không cần COOP/COEP, là cấu hình dễ xung đột với script quảng cáo Chậm hơn đa luồng
Không dùng Ghostscript/MuPDF Giấy phép AGPL ràng buộc công bố mã nguồn Nén kém hơn ở một số tệp

1.8. Lộ trình Phase 2 (tính năng cần Backend)
Chỉ bắt đầu khi đã có tệp người dùng ổn định. Ngưỡng đề xuất: trên 10.000 người dùng hoạt động mỗi tháng trong 3 tháng liên tiếp và doanh thu đủ bù chi phí máy chủ dự kiến.
Trình duyệt --HTTPS--> API Gateway --> Hàng đợi --> Worker chuyển đổi
^ | |
| +--> Object Storage tạm <-----+
+------ link tải có hạn (tệp tự xóa, ví dụ sau 1 giờ)

• Tính năng: PDF ↔ Word, OCR, chuyển đổi Office sang PDF.
• Bắt buộc hỏi đồng ý rõ ràng trước khi tải tệp lên; tách biệt với công cụ client-side.
• Cần giới hạn tần suất, quét tệp độc hại, mã hóa đường truyền, chính sách xóa tệp.
• Cập nhật Privacy Policy và thông điệp Zero-Upload trước khi phát hành.
1.9. Giả định, ràng buộc và rủi ro
Rủi ro / ràng buộc Cách xử lý
Gói Vercel Hobby chỉ dành cho mục đích phi thương mại; quảng cáo AdSense được tính là thương mại Dùng gói Vercel Pro hoặc nhà cung cấp hosting tĩnh cho phép thương mại (ví dụ Cloudflare Pages, kiểm tra điều khoản khi triển khai). Netlify cũng phải rà điều khoản.
Màn chờ 3–5 giây có quảng cáo mâu thuẫn với “Tức thì” và có rủi ro chính sách AdSense Xem NFR-AD và MH-4. Khuyến nghị hiển thị kết quả ngay, không tạo độ trễ giả.
Chi phí “0đ” chỉ đúng cho máy chủ xử lý Vẫn có thể phát sinh tên miền, phí đăng ký nhà phát triển Chrome Web Store, hosting khi lưu lượng lớn.
Nền tảng Donate không hỗ trợ nhận tiền ở mọi quốc gia Xác minh khả năng nhận tiền tại Việt Nam của Buy Me a Coffee và PayPal trước khi tích hợp; dự phòng Ko-fi.
Máy di động ít RAM Ngưỡng cảnh báo theo thiết bị, chia lô, đề xuất chia phần.

PHẦN 2: XÁC ĐỊNH TÁC NHÂN (ACTORS)
Theo UML, actor là thực thể bên ngoài tương tác với hệ thống. Engine xử lý client-side về kỹ thuật là thành phần bên trong; tài liệu vẫn liệt kê theo yêu cầu, dưới dạng actor hệ thống hỗ trợ.
Mã Actor Loại Vai trò và tương tác Use Case liên quan
A-01 Người dùng vãng lai trên Web Chính, con người Chọn công cụ, nạp tệp, tùy chỉnh, tải kết quả, đổi ngôn ngữ, donate. Không đăng nhập. UC-01 đến UC-06
A-02 Người dùng Chrome Extension Chính, con người Dùng popup và trang công cụ, chỉnh cài đặt, chuyển sang Web cho tác vụ nặng. UC-01, 02, 03, 05, 06, 07, 08
A-03 Trình duyệt / Engine client-side Hỗ trợ, hệ thống Cung cấp File API, Canvas, Worker; chạy pdf-lib, pdfjs, WASM; tạo tệp tải xuống. UC-01 đến UC-04
A-04 Google AdSense Ngoài, hệ thống Phân phối quảng cáo trên Web sau khi có đồng ý cookie (khi luật yêu cầu). Không được truy cập chủ đích vào dữ liệu tệp. Không có trên Extension. UC-09
A-05 Cổng Donate bên thứ 3 Ngoài, hệ thống Momo/QR ngân hàng (VN); Buy Me a Coffee, PayPal (quốc tế). Giao dịch diễn ra ngoài hệ thống. UC-06

PHẦN 3: SƠ ĐỒ USE CASE TỔNG QUÁT
3.1. Danh sách Use Case
Mã Tên Use Case Nhóm Actor Ưu tiên
UC-01 Nén dung lượng PDF Lõi A-01, A-02, A-03 Must
UC-02 Cắt / Tách trang PDF Lõi A-01, A-02, A-03 Must
UC-03 Chuyển đổi Ảnh sang PDF Lõi A-01, A-02, A-03 Must
UC-04 Chỉnh sửa PDF trực tuyến Lõi A-01, A-03 Must
UC-05 Chuyển đổi ngôn ngữ EN/VI Phụ trợ A-01, A-02 Must
UC-06 Quyên góp / Donate Phụ trợ A-01, A-02, A-05 Should
UC-07 Quản lý cài đặt Extension Phụ trợ A-02 Should
UC-08 Mở bản Web đầy đủ Phụ trợ A-02 Should
UC-09 Hiển thị quảng cáo và quản lý đồng ý cookie Phụ trợ A-01, A-04 Should

3.2. Sơ đồ Use Case

3.3. Mã Mermaid
Dán đoạn mã sau vào mermaid.live để vẽ lại. Mermaid không có loại sơ đồ Use Case riêng nên dùng flowchart.
flowchart LR
G["Người dùng Web"]
E["Người dùng Extension"]
subgraph SYS["Hệ thống OmniPDF"]
UC1(["UC-01 Nén PDF"])
UC2(["UC-02 Cắt/Tách PDF"])
UC3(["UC-03 Ảnh sang PDF"])
UC4(["UC-04 Chỉnh sửa PDF"])
UC5(["UC-05 Đổi ngôn ngữ EN/VI"])
UC6(["UC-06 Donate"])
UC7(["UC-07 Cài đặt Extension"])
UC8(["UC-08 Mở bản Web"])
UC9(["UC-09 Quảng cáo và đồng ý cookie"])
end
ENG["Engine client-side"]
ADS["Google AdSense"]
PAY["Cổng Donate"]

G --- UC1 & UC2 & UC3 & UC4 & UC5 & UC6 & UC9
E --- UC1 & UC2 & UC3 & UC5 & UC6 & UC7 & UC8
UC1 & UC2 & UC3 & UC4 --- ENG
UC9 --- ADS
UC6 --- PAY

PHẦN 4: ĐẶC TẢ CHI TIẾT 4 USE CASE CỐT LÕI
4.1. UC-01: Nén dung lượng PDF
pdf-lib không có sẵn chức năng nén ảnh, nên ba mức nén dùng ba chiến lược khác nhau:
Mức Kỹ thuật Ảnh hưởng
Nhẹ (chất lượng cao) Không mất dữ liệu: qpdf-wasm nén lại stream, gộp object stream, bỏ đối tượng thừa Giữ nguyên chất lượng; mức giảm thường thấp
Cân bằng (mặc định) Bước Nhẹ, cộng với nén lại ảnh nhúng (JPEG khoảng 0,72; tối đa khoảng 150 DPI) Giữ chữ chọn được; ảnh giảm nhẹ
Tối đa Render từng trang thành JPEG (khoảng 96–110 DPI, chất lượng 0,55) rồi dựng PDF mới MẤT chữ chọn/tìm được, liên kết, form; phải xác nhận trước

Mã UC UC-01
Tên UC Nén dung lượng PDF (Compress PDF)
Actor A-01/A-02 (chính), A-03 (hỗ trợ)
Mức ưu tiên Must
Mô tả tóm tắt Giảm dung lượng PDF ngay trên trình duyệt theo 3 mức.
Tiền điều kiện Trình duyệt được hỗ trợ; thư viện đã tải được; người dùng có ít nhất 1 tệp PDF.
Hậu điều kiện Thành công: có tệp PDF mới để tải, tệp gốc không đổi. Thất bại: không sinh tệp, tài nguyên được giải phóng.
Luồng sự kiện chính (Main Flow)

1. Người dùng mở công cụ Nén PDF.
2. Người dùng kéo-thả hoặc chọn tệp PDF.
3. Hệ thống kiểm tra magic bytes “%PDF-”, dung lượng và mã hóa.
4. Hệ thống hiển thị tên tệp, số trang, dung lượng gốc, ảnh trang đầu.
5. Người dùng chọn mức nén (mặc định: Cân bằng).
6. Người dùng bấm “Nén PDF”.
7. Hệ thống chuyển ArrayBuffer sang Web Worker (Transferable).
8. Engine xử lý theo mức đã chọn, gửi tiến trình theo trang/ảnh.
9. Engine kiểm tra tệp kết quả mở lại được và đủ số trang.
10. Hệ thống hiển thị dung lượng trước, sau và % giảm = (trước − sau) / trước × 100.
11. Người dùng bấm “Tải xuống” (tên mặc định: <tên gốc>-compressed.pdf).
12. Hệ thống thu hồi Object URL khi người dùng rời màn hình hoặc làm tệp mới.
    Luồng thay thế (Alternative Flows)
    UC-01-A1: Đổi mức nén Sau khi xem kết quả, chọn mức khác; hệ thống nén lại từ tệp GỐC, không nén chồng.
    UC-01-A2: Không giảm được Nếu tệp mới ≥ tệp gốc: báo “Tệp đã được tối ưu”, không tạo % âm, gợi ý mức mạnh hơn.
    UC-01-A3: Hủy Bấm Hủy khi đang xử lý: terminate Worker, quay về bước 5.
    UC-01-A4: Chọn Tối đa Hiển thị cảnh báo mất lớp chữ; chỉ chạy khi người dùng đồng ý.
    Luồng ngoại lệ (Exception Flows)
    UC-01-E1: Sai định dạng Kiểm tra cả phần mở rộng, MIME và magic bytes. Từ chối tệp, nêu tên tệp và định dạng được hỗ trợ; các tệp hợp lệ khác vẫn giữ nguyên.
    UC-01-E2: Tệp hỏng / 0 byte Parser báo lỗi; hiển thị “Không đọc được tệp, tệp có thể bị hỏng”, cho phép chọn tệp khác. Không làm sập phiên làm việc.
    UC-01-E3: Thiếu RAM / Worker chết Bắt RangeError hoặc sự kiện lỗi của Worker; hủy Worker, giải phóng tài nguyên, tạo Worker mới; gợi ý giảm chất lượng, chia nhỏ tệp hoặc dùng máy tính. Lưu ý: khi trình duyệt đóng hẳn tab vì hết RAM thì không thể bắt lỗi, nên phải cảnh báo trước theo ngưỡng.
    UC-01-E4: Không tải được WASM/thư viện Cho phép thử lại; nếu trình duyệt không hỗ trợ thì liệt kê trình duyệt được hỗ trợ.
    UC-01-E5: PDF có mật khẩu pdfjs-dist phát hiện PasswordException và hỏi mật khẩu. pdf-lib không tự giải mã, vì vậy tệp được giải mã cục bộ bằng qpdf-wasm với mật khẩu người dùng nhập. Sai mật khẩu: cho nhập lại; bỏ qua: hủy thao tác. Mật khẩu chỉ nằm trong RAM, không lưu, không ghi log. Phải báo rõ tệp kết quả không còn mật khẩu.
    UC-01-E6: PDF có chữ ký số Cảnh báo việc ghi lại tệp sẽ làm chữ ký mất hiệu lực; yêu cầu xác nhận.
    Quy tắc nghiệp vụ (Business Rules)
    BR-01 Không bao giờ ghi đè tệp gốc.
    BR-02 Không hứa tỉ lệ nén cố định vì phụ thuộc nội dung.
    Tiêu chí chấp nhận (Acceptance Criteria)
    AC-01 PDF nhiều ảnh chụp ở mức Cân bằng cho tệp nhỏ hơn và giữ được chữ chọn được.
    AC-02 Số trang kết quả bằng số trang gốc.
    AC-03 Tab Network không có request nào mang dữ liệu tệp.

4.2. UC-02: Cắt / Tách trang PDF
Cú pháp khoảng trang: danh sách phân tách bằng dấu phẩy, mỗi phần là một số hoặc a-b (1 ≤ a ≤ b ≤ tổng trang). Ví dụ “1-3, 5” cho kết quả trang 1, 2, 3, 5.
Mã UC UC-02
Tên UC Cắt / Tách trang PDF (Split PDF)
Actor A-01/A-02 (chính), A-03 (hỗ trợ)
Mức ưu tiên Must
Mô tả tóm tắt Trích xuất các trang được chọn thành một PDF, hoặc tách lẻ từng trang vào tệp ZIP.
Tiền điều kiện Có 1 tệp PDF hợp lệ từ 1 trang trở lên.
Hậu điều kiện Thành công: có một PDF hoặc một ZIP. Tệp gốc không đổi.
Luồng sự kiện chính (Main Flow)

1. Người dùng mở công cụ Cắt/Tách PDF.
2. Người dùng nạp tệp PDF.
3. Hệ thống kiểm tra tệp và đọc số trang.
4. Hệ thống render thumbnail theo nhu cầu (lazy), chỉ cho trang đang nhìn thấy.
5. Người dùng chọn chế độ “Trích khoảng trang” hoặc “Tách từng trang”.
6. Người dùng nhập khoảng trang hoặc bấm chọn thumbnail; hai cách đồng bộ với nhau.
7. Hệ thống kiểm tra và xem trước số trang sẽ xuất.
8. Người dùng bấm “Tách PDF”.
9. Worker dùng copyPages của pdf-lib để tạo PDF mới.
10. Hệ thống hiển thị số trang, dung lượng kết quả.
11. Người dùng tải PDF hoặc ZIP.
12. Hệ thống giải phóng canvas, bitmap và Object URL.
    Luồng thay thế (Alternative Flows)
    UC-02-A1: Tách từng trang Tạo page-001.pdf, page-002.pdf… theo thứ tự; đóng gói bằng jszip (STORE để nhanh).
    UC-02-A2: Chọn nhanh Chọn tất cả, bỏ chọn, trang chẵn, trang lẻ.
    UC-02-A3: Mỗi khoảng một tệp Tùy chọn: “1-3, 5” sinh 2 PDF trong ZIP. Mặc định là gộp vào 1 PDF.
    Luồng ngoại lệ (Exception Flows)
    UC-02-E1: Sai định dạng Kiểm tra cả phần mở rộng, MIME và magic bytes. Từ chối tệp, nêu tên tệp và định dạng được hỗ trợ; các tệp hợp lệ khác vẫn giữ nguyên.
    UC-02-E2: Tệp hỏng / 0 byte Parser báo lỗi; hiển thị “Không đọc được tệp, tệp có thể bị hỏng”, cho phép chọn tệp khác. Không làm sập phiên làm việc.
    UC-02-E3: Thiếu RAM / Worker chết Bắt RangeError hoặc sự kiện lỗi của Worker; hủy Worker, giải phóng tài nguyên, tạo Worker mới; gợi ý giảm chất lượng, chia nhỏ tệp hoặc dùng máy tính. Lưu ý: khi trình duyệt đóng hẳn tab vì hết RAM thì không thể bắt lỗi, nên phải cảnh báo trước theo ngưỡng.
    UC-02-E4: Không tải được WASM/thư viện Cho phép thử lại; nếu trình duyệt không hỗ trợ thì liệt kê trình duyệt được hỗ trợ.
    UC-02-E5: PDF có mật khẩu pdfjs-dist phát hiện PasswordException và hỏi mật khẩu. pdf-lib không tự giải mã, vì vậy tệp được giải mã cục bộ bằng qpdf-wasm với mật khẩu người dùng nhập. Sai mật khẩu: cho nhập lại; bỏ qua: hủy thao tác. Mật khẩu chỉ nằm trong RAM, không lưu, không ghi log. Phải báo rõ tệp kết quả không còn mật khẩu.
    UC-02-E6: Khoảng trang sai Ví dụ “0”, “5-2”, “abc”, vượt số trang: báo lỗi ngay dưới ô nhập, vô hiệu nút Tách.
    UC-02-E7: Chưa chọn trang Vô hiệu nút Tách và hiển thị hướng dẫn.
    Quy tắc nghiệp vụ (Business Rules)
    BR-01 Trang trùng lặp được loại bỏ; thứ tự mặc định tăng dần.
    BR-02 PDF trên 500 trang: cảnh báo trước khi tách từng trang.
    Tiêu chí chấp nhận (Acceptance Criteria)
    AC-01 Nhập “1-3, 5” trên tệp 10 trang cho PDF đúng 4 trang.
    AC-02 Tách tệp 10 trang cho ZIP có đúng 10 PDF.
    AC-03 Cuộn danh sách 300 trang không làm đơ giao diện.

4.3. UC-03: Chuyển đổi Ảnh sang PDF
Mã UC UC-03
Tên UC Chuyển đổi Ảnh sang PDF (Images to PDF)
Actor A-01/A-02 (chính), A-03 (hỗ trợ)
Mức ưu tiên Must
Mô tả tóm tắt Ghép JPG, PNG, WebP thành PDF; không đặt giới hạn nhân tạo về số tệp.
Tiền điều kiện Có ít nhất 1 ảnh đúng định dạng.
Hậu điều kiện Thành công: PDF có mỗi ảnh một trang, đúng thứ tự và góc xoay.
Luồng sự kiện chính (Main Flow)

1. Người dùng mở công cụ Ảnh sang PDF.
2. Người dùng kéo-thả hoặc chọn nhiều ảnh.
3. Hệ thống kiểm tra từng tệp, chỉ giữ tham chiếu File (chưa giải mã toàn bộ).
4. Hệ thống tạo thumbnail nhỏ (cạnh dài khoảng 200 px) theo lô, hiển thị lưới ảo hóa.
5. Người dùng kéo-thả sắp xếp, xoay 90°, xóa ảnh.
6. Người dùng chọn khổ giấy (A4, Letter, Fit), hướng, lề (0 / nhỏ / lớn), chất lượng.
7. Hệ thống ước tính dung lượng và cảnh báo nếu vượt ngưỡng thiết bị.
8. Người dùng bấm “Tạo PDF”.
9. Worker xử lý tuần tự từng lô: đọc, giải mã, chỉnh hướng EXIF, xoay, co theo giới hạn, nhúng vào trang.
10. Sau mỗi ảnh đóng ImageBitmap, thu nhỏ canvas; sau mỗi lô cập nhật tiến trình và nhường luồng.
11. Worker lưu PDF và chuyển kết quả về UI bằng Transferable.
12. Người dùng tải tệp; hệ thống revoke Object URL.
    Luồng thay thế (Alternative Flows)
    UC-03-A1: Thêm ảnh sau Ảnh mới nối vào cuối, giữ nguyên thứ tự và thiết lập.
    UC-03-A2: Sắp xếp tự động Theo tên (natural sort: img2 trước img10) hoặc ngày sửa.
    UC-03-A3: Chia phần Khi ước tính vượt ngưỡng: đề xuất xuất nhiều tệp part-01.pdf, part-02.pdf; xuất và giải phóng từng phần.
    UC-03-A4: Hủy Terminate Worker; danh sách ảnh được giữ nguyên.
    Luồng ngoại lệ (Exception Flows)
    UC-03-E1: Sai định dạng Kiểm tra cả phần mở rộng, MIME và magic bytes. Từ chối tệp, nêu tên tệp và định dạng được hỗ trợ; các tệp hợp lệ khác vẫn giữ nguyên.
    UC-03-E2: Tệp hỏng / 0 byte Parser báo lỗi; hiển thị “Không đọc được tệp, tệp có thể bị hỏng”, cho phép chọn tệp khác. Không làm sập phiên làm việc.
    UC-03-E3: Thiếu RAM / Worker chết Bắt RangeError hoặc sự kiện lỗi của Worker; hủy Worker, giải phóng tài nguyên, tạo Worker mới; gợi ý giảm chất lượng, chia nhỏ tệp hoặc dùng máy tính. Lưu ý: khi trình duyệt đóng hẳn tab vì hết RAM thì không thể bắt lỗi, nên phải cảnh báo trước theo ngưỡng.
    UC-03-E4: Không tải được WASM/thư viện Cho phép thử lại; nếu trình duyệt không hỗ trợ thì liệt kê trình duyệt được hỗ trợ.
    UC-03-E5: Một số ảnh lỗi Đánh dấu ảnh lỗi trên lưới, cho phép “Bỏ qua ảnh lỗi” hoặc xóa; không hủy toàn bộ.
    UC-03-E6: Ảnh quá lớn Ảnh vượt giới hạn canvas được giải mã kèm resize; nếu vẫn lỗi thì báo theo tên.
    UC-03-E7: HEIC/GIF Chưa hỗ trợ; hướng dẫn chuyển sang JPG/PNG.
    Quy tắc nghiệp vụ (Business Rules)
    BR-01 Fit: kích thước trang theo ảnh. A4 = 595,28 × 841,89 pt; Letter = 612 × 792 pt.
    BR-02 Giữ tỉ lệ ảnh, căn giữa trong vùng trong lề, không kéo méo.
    BR-03 PDF tệp đơn không phải mật khẩu nên không có luồng mật khẩu.
    Tiêu chí chấp nhận (Acceptance Criteria)
    AC-01 300 ảnh JPG khoảng 3 MB trên máy tính RAM 8 GB hoàn tất (chế độ Cân bằng), giao diện vẫn phản hồi.
    AC-02 Thử 500 ảnh: hoặc hoàn tất, hoặc đề xuất chia phần trước khi hết RAM.
    AC-03 Thứ tự trang khớp thứ tự trên lưới.
    AC-04 Lặp 5 lần liên tiếp, bộ nhớ không tăng dần không hồi phục.

Cơ chế xử lý theo lô và giải phóng bộ nhớ (UC-03)
Nguyên nhân gốc: ảnh JPEG 3 MB khi giải mã có thể chiếm khoảng 48 MB RAM (4000 × 3000 × 4 byte). Giải mã đồng thời 500 ảnh cần khoảng 24 GB, nên bắt buộc giải mã từng ảnh và đóng ngay.
Giới hạn còn lại: pdf-lib giữ toàn bộ tài liệu đầu ra trong RAM cho tới khi save(). Chia lô chỉ giảm bộ nhớ giải mã, không làm tệp đầu ra nhỏ đi. Vì vậy cần thêm ngân sách dung lượng đầu ra và chia phần.
Phương án Ưu điểm Nhược điểm
A. pdf-lib một tệp Dễ viết, dễ bảo trì RAM tăng theo tổng dung lượng
B. pdf-lib chia phần (khuyến nghị MVP) Đỉnh RAM có chặn, độ phức tạp thấp Người dùng nhận nhiều tệp
C. Tự ghi PDF dạng stream vào OPFS Một tệp, ít RAM Phải tự viết và kiểm thử trình ghi PDF

Ngân sách khởi điểm đề xuất cho mỗi phần: 150 MB trên di động, 400 MB trên desktop; hiệu chỉnh sau khi đo thực tế.
type Img = { file: File; rotate: 0 | 90 | 180 | 270 };
const BATCH = 10; // số ảnh giữa hai lần nhường luồng
const MAX_EDGE = 2480; // khoảng 300 DPI cho cạnh dài A4

// Giải mã MỘT ảnh, chuẩn hóa thành JPEG, rồi trả bộ nhớ ngay
async function toJpeg({ file, rotate }: Img, quality = 0.82) {
// 'from-image' áp dụng hướng EXIF của ảnh chụp điện thoại
const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
const k = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height));
const w = Math.round(bmp.width _ k), h = Math.round(bmp.height _ k);
const swap = rotate % 180 !== 0; // xoay 90/270 thì đổi rộng - cao
const canvas = new OffscreenCanvas(swap ? h : w, swap ? w : h);
try {
const ctx = canvas.getContext('2d')!;
ctx.fillStyle = '#fff'; // JPEG không có nền trong suốt
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.translate(canvas.width / 2, canvas.height / 2);
ctx.rotate((rotate \* Math.PI) / 180);
ctx.drawImage(bmp, -w / 2, -h / 2, w, h);
const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
return new Uint8Array(await blob.arrayBuffer());
} finally {
bmp.close(); // giải phóng bitmap đã giải mã
canvas.width = canvas.height = 0; // trả bộ đệm canvas
}
}

export async function imagesToPdf(
items: Img[], budget: number,
emit: (pdf: Uint8Array) => Promise<void>, // tải/ghi xong một phần
onProgress: (done: number) => void,
) {
let doc = await PDFDocument.create();
let used = 0;
const flush = async () => {
if (doc.getPageCount() === 0) return;
await emit(await doc.save());
doc = await PDFDocument.create(); // bỏ tham chiếu để GC thu hồi
used = 0;
};
for (let i = 0; i < items.length; i++) { // tuần tự, không Promise.all
const bytes = await toJpeg(items[i]);
if (used + bytes.length > budget) await flush();
const img = await doc.embedJpg(bytes);
// Minh họa chế độ Fit; A4/Letter/lề tính tại hàm layout riêng
const page = doc.addPage([img.width, img.height]);
page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
used += bytes.length;
onProgress(i + 1);
if ((i + 1) % BATCH === 0) await new Promise(r => setTimeout(r)); // nhận lệnh hủy
}
await flush();
}

4.4. UC-04: Chỉnh sửa PDF trực tuyến
Mã UC UC-04
Tên UC Chỉnh sửa PDF trực tuyến (Edit PDF)
Actor A-01 (chính), A-03 (hỗ trợ)
Mức ưu tiên Must
Mô tả tóm tắt Thêm chữ, ảnh, chữ ký, nét vẽ, highlight, hình khối; xóa và xoay trang; Undo/Redo; xuất PDF.
Tiền điều kiện Có 1 PDF hợp lệ; màn hình đủ rộng (di động dùng giao diện rút gọn).
Hậu điều kiện Thành công: PDF mới chứa các thay đổi. Tệp gốc không đổi.
Luồng sự kiện chính (Main Flow)

1. Người dùng mở trình chỉnh sửa và nạp PDF.
2. Hệ thống kiểm tra tệp, hiển thị cột thumbnail và trang đầu.
3. Hệ thống đặt một lớp overlay (Konva) khớp trên canvas trang.
4. Người dùng chọn công cụ: Text, Image, Signature, Draw, Highlight, Shape.
5. Text: nhập nội dung, chọn font, cỡ, màu. Image: chọn JPG/PNG. Signature: vẽ trên bảng ký rồi đặt lên trang.
6. Người dùng di chuyển, đổi kích thước, xoay hoặc xóa đối tượng.
7. Người dùng xoay hoặc xóa trang từ cột thumbnail.
8. Mỗi thao tác được ghi vào lịch sử lệnh; người dùng Undo/Redo.
9. Người dùng bấm “Xuất PDF”.
10. Engine quy đổi tọa độ canvas sang tọa độ PDF, nhúng font, ảnh, nét vẽ; áp dụng xoay/xóa trang.
11. Engine lưu tệp và hệ thống hiển thị màn hình kết quả.
12. Người dùng tải tệp; tài nguyên được giải phóng.
    Luồng thay thế (Alternative Flows)
    UC-04-A1: Phóng to/thu nhỏ Zoom 50–300%; đối tượng lưu theo đơn vị PDF nên không lệch.
    UC-04-A2: Undo sau xóa trang Khôi phục trang cùng mọi đối tượng trên trang.
    UC-04-A3: Dùng lại chữ ký Giữ trong bộ nhớ phiên; không lưu lâu dài nếu người dùng chưa đồng ý.
    UC-04-A4: Rời trang khi chưa xuất Hiện cảnh báo mất thay đổi.
    Luồng ngoại lệ (Exception Flows)
    UC-04-E1: Sai định dạng Kiểm tra cả phần mở rộng, MIME và magic bytes. Từ chối tệp, nêu tên tệp và định dạng được hỗ trợ; các tệp hợp lệ khác vẫn giữ nguyên.
    UC-04-E2: Tệp hỏng / 0 byte Parser báo lỗi; hiển thị “Không đọc được tệp, tệp có thể bị hỏng”, cho phép chọn tệp khác. Không làm sập phiên làm việc.
    UC-04-E3: Thiếu RAM / Worker chết Bắt RangeError hoặc sự kiện lỗi của Worker; hủy Worker, giải phóng tài nguyên, tạo Worker mới; gợi ý giảm chất lượng, chia nhỏ tệp hoặc dùng máy tính. Lưu ý: khi trình duyệt đóng hẳn tab vì hết RAM thì không thể bắt lỗi, nên phải cảnh báo trước theo ngưỡng.
    UC-04-E4: Không tải được WASM/thư viện Cho phép thử lại; nếu trình duyệt không hỗ trợ thì liệt kê trình duyệt được hỗ trợ.
    UC-04-E5: PDF có mật khẩu pdfjs-dist phát hiện PasswordException và hỏi mật khẩu. pdf-lib không tự giải mã, vì vậy tệp được giải mã cục bộ bằng qpdf-wasm với mật khẩu người dùng nhập. Sai mật khẩu: cho nhập lại; bỏ qua: hủy thao tác. Mật khẩu chỉ nằm trong RAM, không lưu, không ghi log. Phải báo rõ tệp kết quả không còn mật khẩu.
    UC-04-E6: Font thiếu glyph Dùng Noto Sans (hỗ trợ tiếng Việt) làm dự phòng; cảnh báo ký tự không hiển thị được.
    UC-04-E7: Xóa trang cuối cùng Không cho phép; tài liệu phải còn ít nhất 1 trang.
    UC-04-E8: PDF có form/chữ ký số Cảnh báo tương tác form có thể không giữ nguyên, chữ ký số sẽ mất hiệu lực.
    Quy tắc nghiệp vụ (Business Rules)
    BR-01 Phase 1 chỉ thêm lớp nội dung, không sửa chữ có sẵn.
    BR-02 Lịch sử tối thiểu 50 bước, lưu dạng lệnh thay vì chụp ảnh trang.
    BR-03 Khung che màu KHÔNG phải xóa thông tin (redaction); phải ghi rõ trên giao diện.
    Tiêu chí chấp nhận (Acceptance Criteria)
    AC-01 Văn bản tiếng Việt có dấu xuất ra đúng.
    AC-02 Vị trí trong tệp xuất lệch không quá 2 pt so với màn hình, kể cả trang đã xoay.
    AC-03 Undo/Redo đúng cho thêm, sửa, di chuyển, xóa đối tượng và trang.

Luồng logic quy đổi tọa độ và Undo/Redo
Nguyên nhân gốc của lỗi lệch vị trí: canvas có gốc ở góc trên trái, PDF có gốc ở góc dưới trái; ngoài ra còn zoom, xoay trang và CropBox. Không tự trừ chiều cao bằng tay; dùng viewport của pdfjs:
const viewport = page.getViewport({ scale: zoom }); // đã tính xoay và CropBox
// Đổi điểm trên màn hình (CSS px) sang đơn vị PDF trước khi lưu vào state
const [pdfX, pdfY] = viewport.convertToPdfPoint(screenX, screenY);

// Mỗi thao tác là một lệnh có thể đảo ngược
interface Command { do(): void; undo(): void }
const done: Command[] = [], undone: Command[] = [];
function run(c: Command) { c.do(); done.push(c); undone.length = 0; }
function undo() { const c = done.pop(); if (c) { c.undo(); undone.push(c); } }
function redo() { const c = undone.pop(); if (c) { c.do(); done.push(c); } }

PHẦN 5: YÊU CẦU PHI CHỨC NĂNG
5.1. Hiệu năng và quản lý bộ nhớ
Mã Yêu cầu Cách kiểm chứng
NFR-P01 Tác vụ nặng chạy trong Web Worker; main thread không bị chặn quá 200 ms Performance panel
NFR-P02 Mọi tác vụ trên 1 giây có tiến trình và nút Hủy Kiểm thử thủ công
NFR-P03 UC-03 giải mã tuần tự, chia lô, có ngân sách đầu ra Thử 100, 300, 500 ảnh
NFR-P04 Chỉ tải thư viện/WASM khi mở công cụ tương ứng (code splitting) Phân tích bundle
NFR-P05 Thumbnail và danh sách lớn dùng lazy render, virtualization PDF 500 trang
NFR-P06 Terminate Worker sau tác vụ lớn; đóng ImageBitmap, revoke URL, destroy tài liệu pdfjs Memory snapshot
NFR-P07 Ngưỡng cảnh báo tệp PDF: 100 MB di động, 300 MB desktop (hiệu chỉnh sau đo) Kiểm thử thiết bị thật

5.2. Bảo mật và quyền riêng tư
Mã Yêu cầu Cách kiểm chứng
NFR-S01 Zero-Upload: không gửi nội dung, tên tệp, thumbnail, mật khẩu qua mạng Tab Network, kiểm thử E2E chặn request
NFR-S02 Công cụ hoạt động khi ngắt mạng sau khi tài nguyên đã tải Kiểm thử offline
NFR-S03 Content Security Policy chặt; khóa phiên bản thư viện, rà lỗ hổng phụ thuộc CI: pnpm audit
NFR-S04 Analytics/log lỗi không chứa dữ liệu tệp Rà payload
NFR-S05 Script quảng cáo chạy cùng trang có thể đọc DOM: không đặt tên tệp vào URL, title; cân nhắc không tải quảng cáo trong trình chỉnh sửa Review mã và thiết kế
NFR-S06 Đặt isEvalSupported = false cho pdfjs và cập nhật thư viện thường xuyên vì tệp PDF là đầu vào không tin cậy Review cấu hình

5.3. SEO đa ngôn ngữ và Core Web Vitals
Mã Yêu cầu Cách kiểm chứng
NFR-SEO01 URL: /en/..., /vi/...; ví dụ /en/compress-pdf và /vi/nen-pdf Sitemap
NFR-SEO02 Mỗi trang có title, description, canonical, Open Graph riêng Lighthouse
NFR-SEO03 hreflang en, vi và x-default trỏ về bản EN Search Console
NFR-SEO04 LCP ≤ 2,5 giây, INP ≤ 200 ms, CLS ≤ 0,1 (bách phân vị 75) PageSpeed Insights
NFR-SEO05 Mỗi trang công cụ có nội dung hướng dẫn, FAQ và dữ liệu có cấu trúc Rà nội dung
NFR-SEO06 Không tự chuyển hướng cưỡng bức theo IP; người dùng tự đổi ngôn ngữ Kiểm thử

5.4. Tương thích, khả dụng và Manifest V3
Mã Yêu cầu Cách kiểm chứng
NFR-C01 Chrome, Edge, Firefox, Safari: 2 phiên bản chính gần nhất; có phương án dự phòng khi thiếu OffscreenCanvas Ma trận kiểm thử
NFR-C02 Responsive từ 360 px đến desktop DevTools và máy thật
NFR-C03 Hỗ trợ bàn phím, nhãn ARIA, tương phản đạt WCAG 2.1 AA axe, Lighthouse
NFR-X01 Manifest V3; không tải và chạy mã từ xa; WASM đóng gói kèm Rà gói build
NFR-X02 CSP của extension_pages cho phép wasm-unsafe-eval khi dùng WASM manifest.json
NFR-X03 Quyền tối thiểu: chỉ “storage”; không xin host_permissions nếu không cần Rà manifest
NFR-X04 Popup đóng khi mất focus: tác vụ xử lý chạy trong trang tab của extension, không chạy trong popup Kiểm thử đóng popup
NFR-X05 Một mục đích rõ ràng (bộ công cụ PDF), mô tả quyền riêng tư trung thực Rà hồ sơ Web Store

5.5. Quy chuẩn Google AdSense
Chính sách của Google không cho phép quảng cáo trên màn hình không có nội dung của nhà xuất bản hoặc dùng cho cảnh báo, điều hướng; quảng cáo cũng không được che nội dung hay nhiều hơn nội dung. Vì vậy:
Mã Quy tắc
NFR-AD01 Khung quảng cáo đặt trước kích thước để tránh xê dịch bố cục, có nhãn “Quảng cáo”.
NFR-AD02 Cách xa nút Chọn tệp, Xử lý, Tải xuống, Donate; không che, không tạo nút giả, không kêu gọi bấm quảng cáo.
NFR-AD03 Không đặt quảng cáo trong modal tiến trình, popup, trang lỗi, trang cảm ơn trống; không đặt trong Extension.
NFR-AD04 Trang kết quả chỉ có quảng cáo khi vẫn có nội dung thực (hướng dẫn, FAQ, thông số).
NFR-AD05 Khuyến nghị bỏ độ trễ giả 3–5 giây. Nếu chủ dự án vẫn muốn thử, để cấu hình được, mặc định 0, cho phép bỏ qua, không gắn quảng cáo vào màn chờ và tự rà chính sách trước khi bật.
NFR-AD06 Hiển thị CMP xin đồng ý cho người dùng ở khu vực yêu cầu (EEA, Anh, Thụy Sĩ); có Privacy Policy.

5.6. Độ tin cậy, bảo trì và kiểm thử
Mã Yêu cầu
NFR-M01 TypeScript strict; core tách khỏi UI; ESLint và Prettier.
NFR-M02 Unit test core (Vitest), độ phủ mục tiêu ≥ 80%; E2E 4 luồng chính (Playwright).
NFR-M03 Bộ tệp kiểm thử: PDF mã hóa, hỏng, nhiều trang, trang xoay, ảnh EXIF, ảnh trong suốt.
NFR-M04 Mọi chuỗi giao diện và thông báo lỗi lấy từ tệp i18n.

5.7. Đặc tả ngắn các Use Case phụ trợ
UC Luồng chính Hậu điều kiện Ngoại lệ
UC-05 Bấm EN/VI → chuyển sang URL tương ứng (Web) hoặc đổi chuỗi (Extension) → lưu lựa chọn Ngôn ngữ được ghi nhớ Thiếu chuỗi: dùng EN
UC-06 Bấm Donate → chọn QR/Momo hoặc cổng quốc tế → mở tab mới Không lưu dữ liệu thanh toán Cổng lỗi: cho chọn kênh khác
UC-07 Mở cài đặt → chọn ngôn ngữ, mức nén, khổ giấy → lưu chrome.storage.local Áp dụng cho lần sau Lưu lỗi: dùng mặc định và báo
UC-08 Bấm “Mở bản Web” → mở tab đúng công cụ, đúng ngôn ngữ; người dùng chọn lại tệp Tệp không bị truyền qua URL Ngoại tuyến: báo cần mạng
UC-09 Vào Web → hỏi đồng ý nếu cần → tải quảng cáo theo lựa chọn Lưu lựa chọn đồng ý Ad blocker: công cụ vẫn chạy bình thường

PHẦN 6: THIẾT KẾ HÌNH DUNG MÀN HÌNH (UI/UX WIREFRAME)
6.1. MH-1: Trang chủ (Home Page)
+----------------------------------------------------------------------------+
| [Logo OmniPDF] Nén | Cắt | Ảnh->PDF | Sửa PDF [EN|VI] [Donate] |
+----------------------------------------------------------------------------+
| |
| Công cụ PDF miễn phí - Tệp không rời khỏi máy bạn |
| |
| [ NÉN PDF ] | [ CẮT PDF ] | [ ẢNH->PDF ] | [ SỬA PDF ] |
| Giảm dung lượng | Tách trang | Ghép ảnh | Ký, thêm chữ |
| |
+----------------------------------------------------------------------------+
| [ QUẢNG CÁO - khung cố định 728x90 ] |
+----------------------------------------------------------------------------+
| Vì sao chọn OmniPDF | Cách dùng | Câu hỏi thường gặp |
+----------------------------------------------------------------------------+
| Privacy Policy | Terms | Liên hệ | Donate (c) OmniPDF |
+----------------------------------------------------------------------------+

Thành phần UI Mô tả / hành vi
Thanh điều hướng Logo, 4 liên kết công cụ; di động thu vào menu
Nút EN/VI Đổi ngôn ngữ, ghi nhớ lựa chọn
Lưới 4 công cụ Thẻ lớn, desktop 4 cột, mobile 1–2 cột
Banner Ads Dưới lưới công cụ, có khoảng cách an toàn
Chân trang Privacy Policy, Terms, liên hệ, Donate

6.2. MH-2: Workspace chung (Nén, Cắt, Ảnh sang PDF)
+----------------------------------------------------------------------------+
| < Trang chủ Ảnh sang PDF [EN|VI] [Donate] |
+----------------------------------------------------------------------------+
| Kéo & thả tệp vào đây [Chọn tệp] | TÙY CHỌN |
| | Khổ giấy: [A4 v] |
| [img1] [img2] [img3] [img4] | Lề: ( )0 (o)Nhỏ ( )Lớn |
| xoay xóa (kéo để đổi thứ tự) | Chất lượng: [Cân bằng v] |
| [img5] [img6] [+ Thêm] | Ước tính: 24 MB |
| | [ TẠO PDF ] |
+----------------------------------------------------------------------------+
| [ QUẢNG CÁO - tách xa nút thao tác ] |
+----------------------------------------------------------------------------+

Thành phần UI Mô tả / hành vi
Vùng kéo-thả Nhấn hoặc dùng bàn phím để mở hộp chọn tệp
Lưới preview Thumbnail, số thứ tự, xoay, xóa, kéo sắp xếp
Thanh tùy chỉnh Đổi theo công cụ: mức nén; khoảng trang/chế độ tách; khổ giấy, lề. Mobile chuyển xuống dưới
Nút chính Vô hiệu khi chưa đủ điều kiện

6.3. MH-3: Trình chỉnh sửa PDF (PDF Editor Workspace)
+----------------------------------------------------------------------------+
| hop-dong.pdf [EN|VI] [ XUẤT PDF ] |
+----------------------------------------------------------------------------+
| [Chọn][Text][Ảnh][Ký][Vẽ][Highlight][Hình] [Undo][Redo] Zoom [-]100%[+]|
| Font [Noto Sans v] Cỡ [14 v] Màu [#000] |
+----------------------------------------------------------------------------+
| TRANG | |
| [1] xoay xóa | +------------------------------------+ |
| [2] xoay xóa | | Nội dung trang PDF | |
| [3] xoay xóa | | [ Hộp văn bản ] | |
| | | ~chữ ký~ | |
| | +------------------------------------+ |
| | < Trang 1 / 3 > |
+----------------------------------------------------------------------------+

Thành phần UI Mô tả / hành vi
Thanh công cụ Text, Image, Signature, Draw, Highlight, Shape, Undo/Redo
Thanh thuộc tính Thay đổi theo đối tượng đang chọn
Cột thumbnail Chuyển trang, xoay, xóa; mobile thành dải ngang
Khung trang Canvas pdfjs và lớp overlay Konva
Bảng ký Modal: vẽ, Xóa, Dùng chữ ký
Nút Xuất Cố định góc trên phải; không đặt quảng cáo trong editor

6.4. MH-4: Xử lý và tải kết quả
+----------------------------------------------------------------------------+
| TRẠNG THÁI 1 - ĐANG XỬ LÝ |
| Đang nén trang 12/40... [##########..........] 50% [Hủy] |
+----------------------------------------------------------------------------+
| TRẠNG THÁI 2 - HOÀN TẤT |
| Trước: 12,4 MB Sau: 4,1 MB Giảm: 66,9% |
| |
| [[TẢI XUỐNG]] |
| Làm tệp khác |
| |
| Thấy hữu ích? Ủng hộ tác giả: [Momo/QR] [BuyMeACoffee] [PayPal] |
+----------------------------------------------------------------------------+
| Mẹo sử dụng và FAQ (nội dung thực) |
+----------------------------------------------------------------------------+
| [ QUẢNG CÁO - cách nút Tải >= 150 px ] |
+----------------------------------------------------------------------------+

Thành phần UI Mô tả / hành vi
Thanh tiến trình Theo tiến độ thật, có nút Hủy
Thông số kết quả Dung lượng, số trang, % giảm
Nút Tải xuống Nổi bật nhất; khả dụng ngay khi xong
Khung Donate Tùy chọn, không chặn tải. VI ưu tiên Momo/QR; EN ưu tiên cổng quốc tế
Quảng cáo Chỉ ở trang kết quả có nội dung, không nằm trong màn tiến trình

6.5. MH-5: Popup Chrome Extension (380 x 500 px)
+----------------------------------------------------------------------------+
| OmniPDF [EN|VI] [Cài đặt] |
+----------------------------------------------------------------------------+
| [ Nén PDF ] [ Cắt PDF ] |
| [ Ảnh -> PDF ] [ Sửa PDF (mở Web) ] |
+----------------------------------------------------------------------------+
| |
| Thả tệp vào đây hoặc [ Chọn tệp ] |
| (mở tab xử lý của extension) |
| |
+----------------------------------------------------------------------------+
| [ Mở bản Web đầy đủ ] |
| [ Donate ] Tệp không rời khỏi thiết bị |
+----------------------------------------------------------------------------+

Thành phần UI Mô tả / hành vi
Chọn nhanh 4 nút; Sửa PDF mở Web
Thả tệp nhanh Việc kéo tệp từ cửa sổ khác có thể làm popup đóng; nút Chọn tệp mở trang tab của extension để chọn và xử lý ổn định
Mở bản Web Đúng ngôn ngữ và công cụ
Donate Mở trang Donate; không có AdSense

PHẦN 7: ĐỀ XUẤT CẤU TRÚC KỸ THUẬT MONOREPO
7.1. Công cụ quản lý
Lựa chọn Ưu điểm Nhược điểm
pnpm + Turborepo (khuyến nghị) Cài nhanh, cache build, cấu hình gọn Thêm một công cụ cần học
pnpm workspaces thuần Đơn giản nhất Không có cache tác vụ
Nx Nhiều tính năng Nặng so với quy mô này

7.2. Cấu trúc thư mục
omnipdf/
|-- apps/
| |-- web/ # Next.js (App Router, static export)
| | |-- app/[locale]/
| | | |-- page.tsx # Trang chủ
| | | |-- [tool]/page.tsx # Nén, Cắt, Ảnh->PDF (slug theo ngôn ngữ)
| | | `-- edit-pdf/page.tsx
|   |   |-- components/  features/  workers/  messages/{en,vi}.json
|   |   `-- public/fonts, wasm
| `-- extension/                # MV3, build bằng WXT
|       |-- entrypoints/{popup,tool,options,background}
|       |-- _locales/{en,vi}/messages.json
|       `-- wxt.config.ts
|-- packages/
| |-- core/
| | |-- src/{compress,split,images-to-pdf,edit}/
| | |-- src/shared/{validate,errors,memory,types}.ts
| | |-- src/index.ts
| | `-- tests/fixtures/
|   |-- ui/                       # Component dùng chung
|   |-- i18n/                     # Khóa chuỗi dùng chung
|   `-- config/ # tsconfig, eslint
|-- e2e/
|-- pnpm-workspace.yaml
|-- turbo.json
`-- package.json

7.3. Thư viện theo tính năng
Tính năng Thư viện Ghi chú
Nền tảng next, react, typescript, tailwindcss, zustand Trạng thái UI gọn
i18n next-intl; chrome.i18n hoặc bộ chuỗi chung EN mặc định
Đọc, render PDF pdfjs-dist Tự host worker
Ghi, sửa PDF pdf-lib (hoặc fork được bảo trì @cantoo/pdf-lib) Đánh giá tình trạng bảo trì trước khi chốt
Nén, giải mã qpdf-wasm (bản build của qpdf) Kiểm tra giấy phép và độ tin cậy gói npm
Font tiếng Việt @pdf-lib/fontkit, Noto Sans Nhúng font dạng subset
Worker comlink Gọi Worker như hàm async
Ảnh sang PDF @dnd-kit/core, @tanstack/react-virtual Kéo-thả, ảo hóa lưới
Edit PDF konva, react-konva Khuyến nghị hơn fabric
Chữ ký, vẽ tay signature_pad hoặc perfect-freehand
ZIP jszip (hoặc fflate) fflate nhỏ, nhanh hơn
Extension wxt Hỗ trợ MV3
Kiểm thử vitest, playwright

So sánh Konva và Fabric.js
Thư viện Ưu điểm Nhược điểm
Konva Tích hợp React tốt, mô hình layer rõ, hiệu năng ổn Sửa chữ trực tiếp phải tự làm ô nhập
Fabric.js Có sẵn sửa chữ trên canvas, nhiều tính năng đối tượng Cần tự bọc cho React, dễ lẫn hai nguồn state

7.4. Hợp đồng giao tiếp của packages/core
export type CompressLevel = 'light' | 'balanced' | 'max';
export type CoreErrorCode =
| 'INVALID_FORMAT' | 'CORRUPTED' | 'PASSWORD_REQUIRED'
| 'WRONG_PASSWORD' | 'OUT_OF_MEMORY' | 'CANCELLED';

export interface JobOptions {
signal?: AbortSignal; // cho phép hủy
onProgress?: (done: number, total: number) => void;
}
export interface PdfCore {
compress(pdf: Uint8Array, level: CompressLevel, o?: JobOptions): Promise<Uint8Array>;
split(pdf: Uint8Array, ranges: [number, number][], o?: JobOptions): Promise<Uint8Array[]>;
imagesToPdf(files: File[], layout: LayoutOptions, o?: JobOptions): Promise<Uint8Array[]>;
applyEdits(pdf: Uint8Array, ops: EditOperation[], o?: JobOptions): Promise<Uint8Array>;
}
// AbortSignal không truyền thẳng qua Worker: lớp điều phối gửi thông điệp hủy
// hoặc terminate Worker khi người dùng bấm Hủy.

7.5. Kế hoạch triển khai
Mốc Nội dung Điều kiện hoàn thành
M0 Khởi tạo monorepo, CI, i18n, layout Build được web và extension
M1 UC-02 Cắt/Tách (đơn giản nhất, làm trước) Đạt AC của UC-02
M2 UC-03 Ảnh sang PDF, đo bộ nhớ Đạt thử 300 và 500 ảnh
M3 UC-01 Nén Đạt AC, thử nhiều loại PDF
M4 UC-04 Chỉnh sửa Đúng tọa độ và tiếng Việt
M5 Extension Đạt NFR-X, gửi duyệt
M6 SEO, AdSense, Donate, Privacy/Terms Core Web Vitals đạt

7.6. Câu lệnh khởi tạo và gợi ý prompt cho Antigravity
mkdir omnipdf && cd omnipdf && git init && pnpm init
mkdir -p apps packages/core/src
printf "packages:\n - apps/_\n - packages/_\n" > pnpm-workspace.yaml
pnpm dlx create-next-app@latest apps/web --ts --tailwind --app --eslint
pnpm dlx wxt@latest init apps/extension
pnpm --dir packages/core init
pnpm --filter ./packages/core add pdf-lib pdfjs-dist jszip

Prompt gợi ý: “Đọc SRS OmniPDF. Chỉ triển khai mốc M0 và M1. Viết logic trong packages/core kèm unit test theo AC của UC-02, sau đó mới làm UI. Không thêm backend, không gửi dữ liệu tệp qua mạng.”
7.7. Các điểm cần chủ dự án quyết định
Câu hỏi Đề xuất
Có giữ màn chờ 3–5 giây không? Không
Hosting nào cho bản có quảng cáo? Hosting tĩnh cho phép thương mại
UC-03 vượt ngân sách: chia phần hay tự viết trình ghi stream? Chia phần ở MVP
Mức nén Tối đa có chấp nhận mất lớp chữ không? Có, kèm xác nhận

— Hết tài liệu —

OmniPDF
TÀI LIỆU PHÂN TÍCH & ĐẶC TẢ YÊU CẦU PHẦN MỀM
Software Requirements Specification (SRS)
Web công cụ xử lý PDF & Chrome Extension (Manifest V3)

Phiên bản 1.0 • 25/12/2026
Vai trò biên soạn: Senior Business Analyst & Solution Architect
MỤC LỤC
GIỚI THIỆU TÀI LIỆU 1
Thông tin tài liệu 1
Thuật ngữ và viết tắt 1
Quy ước ưu tiên 1
PHẦN 1: TỔNG QUAN DỰ ÁN & PHẠM VI 1
1.1. Bối cảnh và vấn đề 1
1.2. Mục tiêu hệ thống 1
1.3. Đối tượng người dùng mục tiêu 1
1.4. Giá trị cốt lõi 1
1.5. Phạm vi: Web và Chrome Extension 1
1.6. Kiến trúc tổng thể Phase 1 1
1.7. Quyết định kiến trúc 1
1.8. Lộ trình Phase 2 (tính năng cần Backend) 1
1.9. Giả định, ràng buộc và rủi ro 1
PHẦN 2: XÁC ĐỊNH TÁC NHÂN (ACTORS) 1
PHẦN 3: SƠ ĐỒ USE CASE TỔNG QUÁT 1
3.1. Danh sách Use Case 1
3.2. Sơ đồ Use Case 1
3.3. Mã Mermaid 1
PHẦN 4: ĐẶC TẢ CHI TIẾT 4 USE CASE CỐT LÕI 1
4.1. UC-01: Nén dung lượng PDF 1
4.2. UC-02: Cắt / Tách trang PDF 1
4.3. UC-03: Chuyển đổi Ảnh sang PDF 1
4.4. UC-04: Chỉnh sửa PDF trực tuyến 1
PHẦN 5: YÊU CẦU PHI CHỨC NĂNG 1
5.1. Hiệu năng và quản lý bộ nhớ 1
5.2. Bảo mật và quyền riêng tư 1
5.3. SEO đa ngôn ngữ và Core Web Vitals 1
5.4. Tương thích, khả dụng và Manifest V3 1
5.5. Quy chuẩn Google AdSense 1
5.6. Độ tin cậy, bảo trì và kiểm thử 1
5.7. Đặc tả ngắn các Use Case phụ trợ 1
PHẦN 6: THIẾT KẾ HÌNH DUNG MÀN HÌNH (UI/UX WIREFRAME) 1
6.1. MH-1: Trang chủ (Home Page) 1
6.2. MH-2: Workspace chung (Nén, Cắt, Ảnh sang PDF) 1
6.3. MH-3: Trình chỉnh sửa PDF (PDF Editor Workspace) 1
6.4. MH-4: Xử lý và tải kết quả 1
6.5. MH-5: Popup Chrome Extension (380 x 500 px) 1
PHẦN 7: ĐỀ XUẤT CẤU TRÚC KỸ THUẬT MONOREPO 1
7.1. Công cụ quản lý 1
7.2. Cấu trúc thư mục 1
7.3. Thư viện theo tính năng 1
7.4. Hợp đồng giao tiếp của packages/core 1
7.5. Kế hoạch triển khai 1
7.6. Câu lệnh khởi tạo và gợi ý prompt cho Antigravity 1
7.7. Các điểm cần chủ dự án quyết định 1

GIỚI THIỆU TÀI LIỆU
Thông tin tài liệu
Mục Nội dung
Tên dự án OmniPDF (tên tạm)
Loại tài liệu Software Requirements Specification (SRS)
Phiên bản 1.0 – Bản dự thảo để rà soát
Ngày lập 25/12/2026
Phạm vi phát hành Giai đoạn 1 (Phase 1): Web và Chrome Extension, xử lý 100% client-side
Đối tượng đọc Chủ dự án, lập trình viên, kiểm thử viên, thiết kế UI/UX

Thuật ngữ và viết tắt
Thuật ngữ Giải thích
Client-side Xử lý diễn ra trên thiết bị của người dùng, trong trình duyệt
WASM (WebAssembly) Mã nhị phân chạy trong trình duyệt với tốc độ gần mã gốc
Web Worker Luồng chạy nền, giúp giao diện không bị đơ
OffscreenCanvas Canvas dùng được trong Worker
Object URL URL tạm trỏ tới Blob; phải revoke để giải phóng
MV3 Manifest V3, chuẩn hiện hành của Chrome Extension
UC / FR / NFR Use Case / Yêu cầu chức năng / Yêu cầu phi chức năng

Quy ước ưu tiên
Mức Ý nghĩa
Must Bắt buộc có ở bản phát hành đầu tiên
Should Nên có; có thể lùi một bản
Could Có thì tốt

PHẦN 1: TỔNG QUAN DỰ ÁN & PHẠM VI
1.1. Bối cảnh và vấn đề
Nhiều công cụ PDF trực tuyến yêu cầu tải tệp lên máy chủ, giới hạn lượt dùng hoặc dung lượng ở bản miễn phí, và chậm khi mạng yếu. Người dùng phải gửi hợp đồng, hồ sơ, giấy tờ cá nhân cho bên thứ ba. OmniPDF giải quyết bằng cách đưa toàn bộ việc xử lý về trình duyệt.
1.2. Mục tiêu hệ thống
Mã Mục tiêu Chỉ số đo (mục tiêu đề xuất)
G-01 Cung cấp 4 công cụ PDF lõi miễn phí, không cần đăng ký 4 công cụ hoạt động trên Web
G-02 Không đưa nội dung tệp ra khỏi thiết bị 0 request mạng chứa dữ liệu tệp
G-03 Phản hồi nhanh, không cold-start máy chủ LCP ≤ 2,5 giây; INP ≤ 200 ms
G-04 Tiếp cận thị trường quốc tế và Việt Nam 100% chuỗi giao diện có EN và VI
G-05 Chi phí máy chủ xử lý bằng 0 Chỉ dùng hosting tĩnh/CDN
G-06 Tạo doanh thu không làm hại trải nghiệm Không vi phạm chính sách AdSense và Chrome Web Store

1.3. Đối tượng người dùng mục tiêu
Nhóm Nhu cầu chính Đặc điểm
Sinh viên, học sinh Gộp ảnh bài tập, nén để nộp bài, ký biểu mẫu Hay dùng điện thoại, máy cấu hình thấp
Nhân viên văn phòng Cắt trang, nén gửi email, điền và ký Ưu tiên nhanh, dùng desktop
Freelancer, hộ kinh doanh Đóng gói ảnh chứng từ, chèn chữ ký Quan tâm riêng tư
Người dùng quốc tế Công cụ miễn phí, giao diện tiếng Anh Đến từ công cụ tìm kiếm

1.4. Giá trị cốt lõi
• Miễn phí: dùng đủ 4 công cụ, không tài khoản, không watermark.
• Tức thì: không chờ tải lên hay hàng đợi máy chủ; lần đầu vẫn cần tải mã và WASM.
• Không giới hạn số lượng ảnh: hệ thống không đặt trần nhân tạo; giới hạn thực tế phụ thuộc RAM và độ phân giải ảnh, phải được cảnh báo minh bạch.
• Bảo mật 100% client-side: nội dung, tên tệp và mật khẩu không được gửi đi đâu.
1.5. Phạm vi: Web và Chrome Extension
Chức năng Website Chrome Extension
Nén PDF Đầy đủ, 3 mức Có (tệp nhẹ, khuyến nghị ≤ 50 MB)
Cắt/Tách PDF Đầy đủ, thumbnail, ZIP Có, chọn khoảng trang (≤ 50 MB)
Ảnh sang PDF Đầy đủ, batch, sắp xếp, xoay Có, khuyến nghị ≤ 30 ảnh; nhiều hơn mở Web
Chỉnh sửa PDF Trình chỉnh sửa đầy đủ Không; điều hướng sang Web
Đổi ngôn ngữ EN/VI Có Có
Google AdSense Có, đúng chính sách KHÔNG
Donate Momo/QR, Buy Me a Coffee, PayPal Nút mở trang Donate
SEO Có Không áp dụng
Cài đặt Ngôn ngữ, giao diện Ngôn ngữ, mức nén mặc định, khổ giấy mặc định

Ngoài phạm vi Phase 1
• Chuyển đổi PDF ↔ Word/Excel/PowerPoint, OCR.
• Tài khoản, lưu trữ đám mây, đồng bộ, cộng tác.
• Sửa trực tiếp chữ có sẵn trong PDF.
• Chữ ký số có chứng thư. Chữ ký vẽ tay chỉ là hình ảnh, không thay thế chữ ký số.
1.6. Kiến trúc tổng thể Phase 1
[CDN hosting tĩnh] --(chỉ tải HTML, JS, WASM, font)--> [Trình duyệt]

[Trình duyệt - dữ liệu tệp không rời khỏi đây]
UI (React/Next.js hoặc trang Extension)
| postMessage (Transferable ArrayBuffer)
v
Web Workers ---> packages/core
| |-- pdf-lib : tạo, sửa, tách PDF
| |-- pdfjs-dist : đọc, render trang
| |-- qpdf-wasm : tối ưu cấu trúc, giải mã
| |-- jszip : đóng gói ZIP
v
Blob --> Object URL --> Tải xuống

Ba tầng logic: UI (hiển thị, nhận thao tác), điều phối (hàng đợi job, tiến trình, hủy) và core (hàm thuần xử lý PDF, không phụ thuộc React, dùng chung cho Web và Extension).
1.7. Quyết định kiến trúc
Quyết định Lý do Đánh đổi
100% client-side Riêng tư, chi phí thấp Bị giới hạn bởi RAM thiết bị
Next.js static export HTML dựng sẵn tốt cho SEO Không dùng middleware/SSR; chọn ngôn ngữ ở client
WASM đơn luồng Không cần COOP/COEP, là cấu hình dễ xung đột với script quảng cáo Chậm hơn đa luồng
Không dùng Ghostscript/MuPDF Giấy phép AGPL ràng buộc công bố mã nguồn Nén kém hơn ở một số tệp

1.8. Lộ trình Phase 2 (tính năng cần Backend)
Chỉ bắt đầu khi đã có tệp người dùng ổn định. Ngưỡng đề xuất: trên 10.000 người dùng hoạt động mỗi tháng trong 3 tháng liên tiếp và doanh thu đủ bù chi phí máy chủ dự kiến.
Trình duyệt --HTTPS--> API Gateway --> Hàng đợi --> Worker chuyển đổi
^ | |
| +--> Object Storage tạm <-----+
+------ link tải có hạn (tệp tự xóa, ví dụ sau 1 giờ)

• Tính năng: PDF ↔ Word, OCR, chuyển đổi Office sang PDF.
• Bắt buộc hỏi đồng ý rõ ràng trước khi tải tệp lên; tách biệt với công cụ client-side.
• Cần giới hạn tần suất, quét tệp độc hại, mã hóa đường truyền, chính sách xóa tệp.
• Cập nhật Privacy Policy và thông điệp Zero-Upload trước khi phát hành.
1.9. Giả định, ràng buộc và rủi ro
Rủi ro / ràng buộc Cách xử lý
Gói Vercel Hobby chỉ dành cho mục đích phi thương mại; quảng cáo AdSense được tính là thương mại Dùng gói Vercel Pro hoặc nhà cung cấp hosting tĩnh cho phép thương mại (ví dụ Cloudflare Pages, kiểm tra điều khoản khi triển khai). Netlify cũng phải rà điều khoản.
Màn chờ 3–5 giây có quảng cáo mâu thuẫn với “Tức thì” và có rủi ro chính sách AdSense Xem NFR-AD và MH-4. Khuyến nghị hiển thị kết quả ngay, không tạo độ trễ giả.
Chi phí “0đ” chỉ đúng cho máy chủ xử lý Vẫn có thể phát sinh tên miền, phí đăng ký nhà phát triển Chrome Web Store, hosting khi lưu lượng lớn.
Nền tảng Donate không hỗ trợ nhận tiền ở mọi quốc gia Xác minh khả năng nhận tiền tại Việt Nam của Buy Me a Coffee và PayPal trước khi tích hợp; dự phòng Ko-fi.
Máy di động ít RAM Ngưỡng cảnh báo theo thiết bị, chia lô, đề xuất chia phần.

PHẦN 2: XÁC ĐỊNH TÁC NHÂN (ACTORS)
Theo UML, actor là thực thể bên ngoài tương tác với hệ thống. Engine xử lý client-side về kỹ thuật là thành phần bên trong; tài liệu vẫn liệt kê theo yêu cầu, dưới dạng actor hệ thống hỗ trợ.
Mã Actor Loại Vai trò và tương tác Use Case liên quan
A-01 Người dùng vãng lai trên Web Chính, con người Chọn công cụ, nạp tệp, tùy chỉnh, tải kết quả, đổi ngôn ngữ, donate. Không đăng nhập. UC-01 đến UC-06
A-02 Người dùng Chrome Extension Chính, con người Dùng popup và trang công cụ, chỉnh cài đặt, chuyển sang Web cho tác vụ nặng. UC-01, 02, 03, 05, 06, 07, 08
A-03 Trình duyệt / Engine client-side Hỗ trợ, hệ thống Cung cấp File API, Canvas, Worker; chạy pdf-lib, pdfjs, WASM; tạo tệp tải xuống. UC-01 đến UC-04
A-04 Google AdSense Ngoài, hệ thống Phân phối quảng cáo trên Web sau khi có đồng ý cookie (khi luật yêu cầu). Không được truy cập chủ đích vào dữ liệu tệp. Không có trên Extension. UC-09
A-05 Cổng Donate bên thứ 3 Ngoài, hệ thống Momo/QR ngân hàng (VN); Buy Me a Coffee, PayPal (quốc tế). Giao dịch diễn ra ngoài hệ thống. UC-06

PHẦN 3: SƠ ĐỒ USE CASE TỔNG QUÁT
3.1. Danh sách Use Case
Mã Tên Use Case Nhóm Actor Ưu tiên
UC-01 Nén dung lượng PDF Lõi A-01, A-02, A-03 Must
UC-02 Cắt / Tách trang PDF Lõi A-01, A-02, A-03 Must
UC-03 Chuyển đổi Ảnh sang PDF Lõi A-01, A-02, A-03 Must
UC-04 Chỉnh sửa PDF trực tuyến Lõi A-01, A-03 Must
UC-05 Chuyển đổi ngôn ngữ EN/VI Phụ trợ A-01, A-02 Must
UC-06 Quyên góp / Donate Phụ trợ A-01, A-02, A-05 Should
UC-07 Quản lý cài đặt Extension Phụ trợ A-02 Should
UC-08 Mở bản Web đầy đủ Phụ trợ A-02 Should
UC-09 Hiển thị quảng cáo và quản lý đồng ý cookie Phụ trợ A-01, A-04 Should

3.2. Sơ đồ Use Case

3.3. Mã Mermaid
Dán đoạn mã sau vào mermaid.live để vẽ lại. Mermaid không có loại sơ đồ Use Case riêng nên dùng flowchart.
flowchart LR
G["Người dùng Web"]
E["Người dùng Extension"]
subgraph SYS["Hệ thống OmniPDF"]
UC1(["UC-01 Nén PDF"])
UC2(["UC-02 Cắt/Tách PDF"])
UC3(["UC-03 Ảnh sang PDF"])
UC4(["UC-04 Chỉnh sửa PDF"])
UC5(["UC-05 Đổi ngôn ngữ EN/VI"])
UC6(["UC-06 Donate"])
UC7(["UC-07 Cài đặt Extension"])
UC8(["UC-08 Mở bản Web"])
UC9(["UC-09 Quảng cáo và đồng ý cookie"])
end
ENG["Engine client-side"]
ADS["Google AdSense"]
PAY["Cổng Donate"]

G --- UC1 & UC2 & UC3 & UC4 & UC5 & UC6 & UC9
E --- UC1 & UC2 & UC3 & UC5 & UC6 & UC7 & UC8
UC1 & UC2 & UC3 & UC4 --- ENG
UC9 --- ADS
UC6 --- PAY

PHẦN 4: ĐẶC TẢ CHI TIẾT 4 USE CASE CỐT LÕI
4.1. UC-01: Nén dung lượng PDF
pdf-lib không có sẵn chức năng nén ảnh, nên ba mức nén dùng ba chiến lược khác nhau:
Mức Kỹ thuật Ảnh hưởng
Nhẹ (chất lượng cao) Không mất dữ liệu: qpdf-wasm nén lại stream, gộp object stream, bỏ đối tượng thừa Giữ nguyên chất lượng; mức giảm thường thấp
Cân bằng (mặc định) Bước Nhẹ, cộng với nén lại ảnh nhúng (JPEG khoảng 0,72; tối đa khoảng 150 DPI) Giữ chữ chọn được; ảnh giảm nhẹ
Tối đa Render từng trang thành JPEG (khoảng 96–110 DPI, chất lượng 0,55) rồi dựng PDF mới MẤT chữ chọn/tìm được, liên kết, form; phải xác nhận trước

Mã UC UC-01
Tên UC Nén dung lượng PDF (Compress PDF)
Actor A-01/A-02 (chính), A-03 (hỗ trợ)
Mức ưu tiên Must
Mô tả tóm tắt Giảm dung lượng PDF ngay trên trình duyệt theo 3 mức.
Tiền điều kiện Trình duyệt được hỗ trợ; thư viện đã tải được; người dùng có ít nhất 1 tệp PDF.
Hậu điều kiện Thành công: có tệp PDF mới để tải, tệp gốc không đổi. Thất bại: không sinh tệp, tài nguyên được giải phóng.
Luồng sự kiện chính (Main Flow)

1. Người dùng mở công cụ Nén PDF.
2. Người dùng kéo-thả hoặc chọn tệp PDF.
3. Hệ thống kiểm tra magic bytes “%PDF-”, dung lượng và mã hóa.
4. Hệ thống hiển thị tên tệp, số trang, dung lượng gốc, ảnh trang đầu.
5. Người dùng chọn mức nén (mặc định: Cân bằng).
6. Người dùng bấm “Nén PDF”.
7. Hệ thống chuyển ArrayBuffer sang Web Worker (Transferable).
8. Engine xử lý theo mức đã chọn, gửi tiến trình theo trang/ảnh.
9. Engine kiểm tra tệp kết quả mở lại được và đủ số trang.
10. Hệ thống hiển thị dung lượng trước, sau và % giảm = (trước − sau) / trước × 100.
11. Người dùng bấm “Tải xuống” (tên mặc định: <tên gốc>-compressed.pdf).
12. Hệ thống thu hồi Object URL khi người dùng rời màn hình hoặc làm tệp mới.
    Luồng thay thế (Alternative Flows)
    UC-01-A1: Đổi mức nén Sau khi xem kết quả, chọn mức khác; hệ thống nén lại từ tệp GỐC, không nén chồng.
    UC-01-A2: Không giảm được Nếu tệp mới ≥ tệp gốc: báo “Tệp đã được tối ưu”, không tạo % âm, gợi ý mức mạnh hơn.
    UC-01-A3: Hủy Bấm Hủy khi đang xử lý: terminate Worker, quay về bước 5.
    UC-01-A4: Chọn Tối đa Hiển thị cảnh báo mất lớp chữ; chỉ chạy khi người dùng đồng ý.
    Luồng ngoại lệ (Exception Flows)
    UC-01-E1: Sai định dạng Kiểm tra cả phần mở rộng, MIME và magic bytes. Từ chối tệp, nêu tên tệp và định dạng được hỗ trợ; các tệp hợp lệ khác vẫn giữ nguyên.
    UC-01-E2: Tệp hỏng / 0 byte Parser báo lỗi; hiển thị “Không đọc được tệp, tệp có thể bị hỏng”, cho phép chọn tệp khác. Không làm sập phiên làm việc.
    UC-01-E3: Thiếu RAM / Worker chết Bắt RangeError hoặc sự kiện lỗi của Worker; hủy Worker, giải phóng tài nguyên, tạo Worker mới; gợi ý giảm chất lượng, chia nhỏ tệp hoặc dùng máy tính. Lưu ý: khi trình duyệt đóng hẳn tab vì hết RAM thì không thể bắt lỗi, nên phải cảnh báo trước theo ngưỡng.
    UC-01-E4: Không tải được WASM/thư viện Cho phép thử lại; nếu trình duyệt không hỗ trợ thì liệt kê trình duyệt được hỗ trợ.
    UC-01-E5: PDF có mật khẩu pdfjs-dist phát hiện PasswordException và hỏi mật khẩu. pdf-lib không tự giải mã, vì vậy tệp được giải mã cục bộ bằng qpdf-wasm với mật khẩu người dùng nhập. Sai mật khẩu: cho nhập lại; bỏ qua: hủy thao tác. Mật khẩu chỉ nằm trong RAM, không lưu, không ghi log. Phải báo rõ tệp kết quả không còn mật khẩu.
    UC-01-E6: PDF có chữ ký số Cảnh báo việc ghi lại tệp sẽ làm chữ ký mất hiệu lực; yêu cầu xác nhận.
    Quy tắc nghiệp vụ (Business Rules)
    BR-01 Không bao giờ ghi đè tệp gốc.
    BR-02 Không hứa tỉ lệ nén cố định vì phụ thuộc nội dung.
    Tiêu chí chấp nhận (Acceptance Criteria)
    AC-01 PDF nhiều ảnh chụp ở mức Cân bằng cho tệp nhỏ hơn và giữ được chữ chọn được.
    AC-02 Số trang kết quả bằng số trang gốc.
    AC-03 Tab Network không có request nào mang dữ liệu tệp.

4.2. UC-02: Cắt / Tách trang PDF
Cú pháp khoảng trang: danh sách phân tách bằng dấu phẩy, mỗi phần là một số hoặc a-b (1 ≤ a ≤ b ≤ tổng trang). Ví dụ “1-3, 5” cho kết quả trang 1, 2, 3, 5.
Mã UC UC-02
Tên UC Cắt / Tách trang PDF (Split PDF)
Actor A-01/A-02 (chính), A-03 (hỗ trợ)
Mức ưu tiên Must
Mô tả tóm tắt Trích xuất các trang được chọn thành một PDF, hoặc tách lẻ từng trang vào tệp ZIP.
Tiền điều kiện Có 1 tệp PDF hợp lệ từ 1 trang trở lên.
Hậu điều kiện Thành công: có một PDF hoặc một ZIP. Tệp gốc không đổi.
Luồng sự kiện chính (Main Flow)

1. Người dùng mở công cụ Cắt/Tách PDF.
2. Người dùng nạp tệp PDF.
3. Hệ thống kiểm tra tệp và đọc số trang.
4. Hệ thống render thumbnail theo nhu cầu (lazy), chỉ cho trang đang nhìn thấy.
5. Người dùng chọn chế độ “Trích khoảng trang” hoặc “Tách từng trang”.
6. Người dùng nhập khoảng trang hoặc bấm chọn thumbnail; hai cách đồng bộ với nhau.
7. Hệ thống kiểm tra và xem trước số trang sẽ xuất.
8. Người dùng bấm “Tách PDF”.
9. Worker dùng copyPages của pdf-lib để tạo PDF mới.
10. Hệ thống hiển thị số trang, dung lượng kết quả.
11. Người dùng tải PDF hoặc ZIP.
12. Hệ thống giải phóng canvas, bitmap và Object URL.
    Luồng thay thế (Alternative Flows)
    UC-02-A1: Tách từng trang Tạo page-001.pdf, page-002.pdf… theo thứ tự; đóng gói bằng jszip (STORE để nhanh).
    UC-02-A2: Chọn nhanh Chọn tất cả, bỏ chọn, trang chẵn, trang lẻ.
    UC-02-A3: Mỗi khoảng một tệp Tùy chọn: “1-3, 5” sinh 2 PDF trong ZIP. Mặc định là gộp vào 1 PDF.
    Luồng ngoại lệ (Exception Flows)
    UC-02-E1: Sai định dạng Kiểm tra cả phần mở rộng, MIME và magic bytes. Từ chối tệp, nêu tên tệp và định dạng được hỗ trợ; các tệp hợp lệ khác vẫn giữ nguyên.
    UC-02-E2: Tệp hỏng / 0 byte Parser báo lỗi; hiển thị “Không đọc được tệp, tệp có thể bị hỏng”, cho phép chọn tệp khác. Không làm sập phiên làm việc.
    UC-02-E3: Thiếu RAM / Worker chết Bắt RangeError hoặc sự kiện lỗi của Worker; hủy Worker, giải phóng tài nguyên, tạo Worker mới; gợi ý giảm chất lượng, chia nhỏ tệp hoặc dùng máy tính. Lưu ý: khi trình duyệt đóng hẳn tab vì hết RAM thì không thể bắt lỗi, nên phải cảnh báo trước theo ngưỡng.
    UC-02-E4: Không tải được WASM/thư viện Cho phép thử lại; nếu trình duyệt không hỗ trợ thì liệt kê trình duyệt được hỗ trợ.
    UC-02-E5: PDF có mật khẩu pdfjs-dist phát hiện PasswordException và hỏi mật khẩu. pdf-lib không tự giải mã, vì vậy tệp được giải mã cục bộ bằng qpdf-wasm với mật khẩu người dùng nhập. Sai mật khẩu: cho nhập lại; bỏ qua: hủy thao tác. Mật khẩu chỉ nằm trong RAM, không lưu, không ghi log. Phải báo rõ tệp kết quả không còn mật khẩu.
    UC-02-E6: Khoảng trang sai Ví dụ “0”, “5-2”, “abc”, vượt số trang: báo lỗi ngay dưới ô nhập, vô hiệu nút Tách.
    UC-02-E7: Chưa chọn trang Vô hiệu nút Tách và hiển thị hướng dẫn.
    Quy tắc nghiệp vụ (Business Rules)
    BR-01 Trang trùng lặp được loại bỏ; thứ tự mặc định tăng dần.
    BR-02 PDF trên 500 trang: cảnh báo trước khi tách từng trang.
    Tiêu chí chấp nhận (Acceptance Criteria)
    AC-01 Nhập “1-3, 5” trên tệp 10 trang cho PDF đúng 4 trang.
    AC-02 Tách tệp 10 trang cho ZIP có đúng 10 PDF.
    AC-03 Cuộn danh sách 300 trang không làm đơ giao diện.

4.3. UC-03: Chuyển đổi Ảnh sang PDF
Mã UC UC-03
Tên UC Chuyển đổi Ảnh sang PDF (Images to PDF)
Actor A-01/A-02 (chính), A-03 (hỗ trợ)
Mức ưu tiên Must
Mô tả tóm tắt Ghép JPG, PNG, WebP thành PDF; không đặt giới hạn nhân tạo về số tệp.
Tiền điều kiện Có ít nhất 1 ảnh đúng định dạng.
Hậu điều kiện Thành công: PDF có mỗi ảnh một trang, đúng thứ tự và góc xoay.
Luồng sự kiện chính (Main Flow)

1. Người dùng mở công cụ Ảnh sang PDF.
2. Người dùng kéo-thả hoặc chọn nhiều ảnh.
3. Hệ thống kiểm tra từng tệp, chỉ giữ tham chiếu File (chưa giải mã toàn bộ).
4. Hệ thống tạo thumbnail nhỏ (cạnh dài khoảng 200 px) theo lô, hiển thị lưới ảo hóa.
5. Người dùng kéo-thả sắp xếp, xoay 90°, xóa ảnh.
6. Người dùng chọn khổ giấy (A4, Letter, Fit), hướng, lề (0 / nhỏ / lớn), chất lượng.
7. Hệ thống ước tính dung lượng và cảnh báo nếu vượt ngưỡng thiết bị.
8. Người dùng bấm “Tạo PDF”.
9. Worker xử lý tuần tự từng lô: đọc, giải mã, chỉnh hướng EXIF, xoay, co theo giới hạn, nhúng vào trang.
10. Sau mỗi ảnh đóng ImageBitmap, thu nhỏ canvas; sau mỗi lô cập nhật tiến trình và nhường luồng.
11. Worker lưu PDF và chuyển kết quả về UI bằng Transferable.
12. Người dùng tải tệp; hệ thống revoke Object URL.
    Luồng thay thế (Alternative Flows)
    UC-03-A1: Thêm ảnh sau Ảnh mới nối vào cuối, giữ nguyên thứ tự và thiết lập.
    UC-03-A2: Sắp xếp tự động Theo tên (natural sort: img2 trước img10) hoặc ngày sửa.
    UC-03-A3: Chia phần Khi ước tính vượt ngưỡng: đề xuất xuất nhiều tệp part-01.pdf, part-02.pdf; xuất và giải phóng từng phần.
    UC-03-A4: Hủy Terminate Worker; danh sách ảnh được giữ nguyên.
    Luồng ngoại lệ (Exception Flows)
    UC-03-E1: Sai định dạng Kiểm tra cả phần mở rộng, MIME và magic bytes. Từ chối tệp, nêu tên tệp và định dạng được hỗ trợ; các tệp hợp lệ khác vẫn giữ nguyên.
    UC-03-E2: Tệp hỏng / 0 byte Parser báo lỗi; hiển thị “Không đọc được tệp, tệp có thể bị hỏng”, cho phép chọn tệp khác. Không làm sập phiên làm việc.
    UC-03-E3: Thiếu RAM / Worker chết Bắt RangeError hoặc sự kiện lỗi của Worker; hủy Worker, giải phóng tài nguyên, tạo Worker mới; gợi ý giảm chất lượng, chia nhỏ tệp hoặc dùng máy tính. Lưu ý: khi trình duyệt đóng hẳn tab vì hết RAM thì không thể bắt lỗi, nên phải cảnh báo trước theo ngưỡng.
    UC-03-E4: Không tải được WASM/thư viện Cho phép thử lại; nếu trình duyệt không hỗ trợ thì liệt kê trình duyệt được hỗ trợ.
    UC-03-E5: Một số ảnh lỗi Đánh dấu ảnh lỗi trên lưới, cho phép “Bỏ qua ảnh lỗi” hoặc xóa; không hủy toàn bộ.
    UC-03-E6: Ảnh quá lớn Ảnh vượt giới hạn canvas được giải mã kèm resize; nếu vẫn lỗi thì báo theo tên.
    UC-03-E7: HEIC/GIF Chưa hỗ trợ; hướng dẫn chuyển sang JPG/PNG.
    Quy tắc nghiệp vụ (Business Rules)
    BR-01 Fit: kích thước trang theo ảnh. A4 = 595,28 × 841,89 pt; Letter = 612 × 792 pt.
    BR-02 Giữ tỉ lệ ảnh, căn giữa trong vùng trong lề, không kéo méo.
    BR-03 PDF tệp đơn không phải mật khẩu nên không có luồng mật khẩu.
    Tiêu chí chấp nhận (Acceptance Criteria)
    AC-01 300 ảnh JPG khoảng 3 MB trên máy tính RAM 8 GB hoàn tất (chế độ Cân bằng), giao diện vẫn phản hồi.
    AC-02 Thử 500 ảnh: hoặc hoàn tất, hoặc đề xuất chia phần trước khi hết RAM.
    AC-03 Thứ tự trang khớp thứ tự trên lưới.
    AC-04 Lặp 5 lần liên tiếp, bộ nhớ không tăng dần không hồi phục.

Cơ chế xử lý theo lô và giải phóng bộ nhớ (UC-03)
Nguyên nhân gốc: ảnh JPEG 3 MB khi giải mã có thể chiếm khoảng 48 MB RAM (4000 × 3000 × 4 byte). Giải mã đồng thời 500 ảnh cần khoảng 24 GB, nên bắt buộc giải mã từng ảnh và đóng ngay.
Giới hạn còn lại: pdf-lib giữ toàn bộ tài liệu đầu ra trong RAM cho tới khi save(). Chia lô chỉ giảm bộ nhớ giải mã, không làm tệp đầu ra nhỏ đi. Vì vậy cần thêm ngân sách dung lượng đầu ra và chia phần.
Phương án Ưu điểm Nhược điểm
A. pdf-lib một tệp Dễ viết, dễ bảo trì RAM tăng theo tổng dung lượng
B. pdf-lib chia phần (khuyến nghị MVP) Đỉnh RAM có chặn, độ phức tạp thấp Người dùng nhận nhiều tệp
C. Tự ghi PDF dạng stream vào OPFS Một tệp, ít RAM Phải tự viết và kiểm thử trình ghi PDF

Ngân sách khởi điểm đề xuất cho mỗi phần: 150 MB trên di động, 400 MB trên desktop; hiệu chỉnh sau khi đo thực tế.
type Img = { file: File; rotate: 0 | 90 | 180 | 270 };
const BATCH = 10; // số ảnh giữa hai lần nhường luồng
const MAX_EDGE = 2480; // khoảng 300 DPI cho cạnh dài A4

// Giải mã MỘT ảnh, chuẩn hóa thành JPEG, rồi trả bộ nhớ ngay
async function toJpeg({ file, rotate }: Img, quality = 0.82) {
// 'from-image' áp dụng hướng EXIF của ảnh chụp điện thoại
const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
const k = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height));
const w = Math.round(bmp.width _ k), h = Math.round(bmp.height _ k);
const swap = rotate % 180 !== 0; // xoay 90/270 thì đổi rộng - cao
const canvas = new OffscreenCanvas(swap ? h : w, swap ? w : h);
try {
const ctx = canvas.getContext('2d')!;
ctx.fillStyle = '#fff'; // JPEG không có nền trong suốt
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.translate(canvas.width / 2, canvas.height / 2);
ctx.rotate((rotate \* Math.PI) / 180);
ctx.drawImage(bmp, -w / 2, -h / 2, w, h);
const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
return new Uint8Array(await blob.arrayBuffer());
} finally {
bmp.close(); // giải phóng bitmap đã giải mã
canvas.width = canvas.height = 0; // trả bộ đệm canvas
}
}

export async function imagesToPdf(
items: Img[], budget: number,
emit: (pdf: Uint8Array) => Promise<void>, // tải/ghi xong một phần
onProgress: (done: number) => void,
) {
let doc = await PDFDocument.create();
let used = 0;
const flush = async () => {
if (doc.getPageCount() === 0) return;
await emit(await doc.save());
doc = await PDFDocument.create(); // bỏ tham chiếu để GC thu hồi
used = 0;
};
for (let i = 0; i < items.length; i++) { // tuần tự, không Promise.all
const bytes = await toJpeg(items[i]);
if (used + bytes.length > budget) await flush();
const img = await doc.embedJpg(bytes);
// Minh họa chế độ Fit; A4/Letter/lề tính tại hàm layout riêng
const page = doc.addPage([img.width, img.height]);
page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
used += bytes.length;
onProgress(i + 1);
if ((i + 1) % BATCH === 0) await new Promise(r => setTimeout(r)); // nhận lệnh hủy
}
await flush();
}

4.4. UC-04: Chỉnh sửa PDF trực tuyến
Mã UC UC-04
Tên UC Chỉnh sửa PDF trực tuyến (Edit PDF)
Actor A-01 (chính), A-03 (hỗ trợ)
Mức ưu tiên Must
Mô tả tóm tắt Thêm chữ, ảnh, chữ ký, nét vẽ, highlight, hình khối; xóa và xoay trang; Undo/Redo; xuất PDF.
Tiền điều kiện Có 1 PDF hợp lệ; màn hình đủ rộng (di động dùng giao diện rút gọn).
Hậu điều kiện Thành công: PDF mới chứa các thay đổi. Tệp gốc không đổi.
Luồng sự kiện chính (Main Flow)

1. Người dùng mở trình chỉnh sửa và nạp PDF.
2. Hệ thống kiểm tra tệp, hiển thị cột thumbnail và trang đầu.
3. Hệ thống đặt một lớp overlay (Konva) khớp trên canvas trang.
4. Người dùng chọn công cụ: Text, Image, Signature, Draw, Highlight, Shape.
5. Text: nhập nội dung, chọn font, cỡ, màu. Image: chọn JPG/PNG. Signature: vẽ trên bảng ký rồi đặt lên trang.
6. Người dùng di chuyển, đổi kích thước, xoay hoặc xóa đối tượng.
7. Người dùng xoay hoặc xóa trang từ cột thumbnail.
8. Mỗi thao tác được ghi vào lịch sử lệnh; người dùng Undo/Redo.
9. Người dùng bấm “Xuất PDF”.
10. Engine quy đổi tọa độ canvas sang tọa độ PDF, nhúng font, ảnh, nét vẽ; áp dụng xoay/xóa trang.
11. Engine lưu tệp và hệ thống hiển thị màn hình kết quả.
12. Người dùng tải tệp; tài nguyên được giải phóng.
    Luồng thay thế (Alternative Flows)
    UC-04-A1: Phóng to/thu nhỏ Zoom 50–300%; đối tượng lưu theo đơn vị PDF nên không lệch.
    UC-04-A2: Undo sau xóa trang Khôi phục trang cùng mọi đối tượng trên trang.
    UC-04-A3: Dùng lại chữ ký Giữ trong bộ nhớ phiên; không lưu lâu dài nếu người dùng chưa đồng ý.
    UC-04-A4: Rời trang khi chưa xuất Hiện cảnh báo mất thay đổi.
    Luồng ngoại lệ (Exception Flows)
    UC-04-E1: Sai định dạng Kiểm tra cả phần mở rộng, MIME và magic bytes. Từ chối tệp, nêu tên tệp và định dạng được hỗ trợ; các tệp hợp lệ khác vẫn giữ nguyên.
    UC-04-E2: Tệp hỏng / 0 byte Parser báo lỗi; hiển thị “Không đọc được tệp, tệp có thể bị hỏng”, cho phép chọn tệp khác. Không làm sập phiên làm việc.
    UC-04-E3: Thiếu RAM / Worker chết Bắt RangeError hoặc sự kiện lỗi của Worker; hủy Worker, giải phóng tài nguyên, tạo Worker mới; gợi ý giảm chất lượng, chia nhỏ tệp hoặc dùng máy tính. Lưu ý: khi trình duyệt đóng hẳn tab vì hết RAM thì không thể bắt lỗi, nên phải cảnh báo trước theo ngưỡng.
    UC-04-E4: Không tải được WASM/thư viện Cho phép thử lại; nếu trình duyệt không hỗ trợ thì liệt kê trình duyệt được hỗ trợ.
    UC-04-E5: PDF có mật khẩu pdfjs-dist phát hiện PasswordException và hỏi mật khẩu. pdf-lib không tự giải mã, vì vậy tệp được giải mã cục bộ bằng qpdf-wasm với mật khẩu người dùng nhập. Sai mật khẩu: cho nhập lại; bỏ qua: hủy thao tác. Mật khẩu chỉ nằm trong RAM, không lưu, không ghi log. Phải báo rõ tệp kết quả không còn mật khẩu.
    UC-04-E6: Font thiếu glyph Dùng Noto Sans (hỗ trợ tiếng Việt) làm dự phòng; cảnh báo ký tự không hiển thị được.
    UC-04-E7: Xóa trang cuối cùng Không cho phép; tài liệu phải còn ít nhất 1 trang.
    UC-04-E8: PDF có form/chữ ký số Cảnh báo tương tác form có thể không giữ nguyên, chữ ký số sẽ mất hiệu lực.
    Quy tắc nghiệp vụ (Business Rules)
    BR-01 Phase 1 chỉ thêm lớp nội dung, không sửa chữ có sẵn.
    BR-02 Lịch sử tối thiểu 50 bước, lưu dạng lệnh thay vì chụp ảnh trang.
    BR-03 Khung che màu KHÔNG phải xóa thông tin (redaction); phải ghi rõ trên giao diện.
    Tiêu chí chấp nhận (Acceptance Criteria)
    AC-01 Văn bản tiếng Việt có dấu xuất ra đúng.
    AC-02 Vị trí trong tệp xuất lệch không quá 2 pt so với màn hình, kể cả trang đã xoay.
    AC-03 Undo/Redo đúng cho thêm, sửa, di chuyển, xóa đối tượng và trang.

Luồng logic quy đổi tọa độ và Undo/Redo
Nguyên nhân gốc của lỗi lệch vị trí: canvas có gốc ở góc trên trái, PDF có gốc ở góc dưới trái; ngoài ra còn zoom, xoay trang và CropBox. Không tự trừ chiều cao bằng tay; dùng viewport của pdfjs:
const viewport = page.getViewport({ scale: zoom }); // đã tính xoay và CropBox
// Đổi điểm trên màn hình (CSS px) sang đơn vị PDF trước khi lưu vào state
const [pdfX, pdfY] = viewport.convertToPdfPoint(screenX, screenY);

// Mỗi thao tác là một lệnh có thể đảo ngược
interface Command { do(): void; undo(): void }
const done: Command[] = [], undone: Command[] = [];
function run(c: Command) { c.do(); done.push(c); undone.length = 0; }
function undo() { const c = done.pop(); if (c) { c.undo(); undone.push(c); } }
function redo() { const c = undone.pop(); if (c) { c.do(); done.push(c); } }

PHẦN 5: YÊU CẦU PHI CHỨC NĂNG
5.1. Hiệu năng và quản lý bộ nhớ
Mã Yêu cầu Cách kiểm chứng
NFR-P01 Tác vụ nặng chạy trong Web Worker; main thread không bị chặn quá 200 ms Performance panel
NFR-P02 Mọi tác vụ trên 1 giây có tiến trình và nút Hủy Kiểm thử thủ công
NFR-P03 UC-03 giải mã tuần tự, chia lô, có ngân sách đầu ra Thử 100, 300, 500 ảnh
NFR-P04 Chỉ tải thư viện/WASM khi mở công cụ tương ứng (code splitting) Phân tích bundle
NFR-P05 Thumbnail và danh sách lớn dùng lazy render, virtualization PDF 500 trang
NFR-P06 Terminate Worker sau tác vụ lớn; đóng ImageBitmap, revoke URL, destroy tài liệu pdfjs Memory snapshot
NFR-P07 Ngưỡng cảnh báo tệp PDF: 100 MB di động, 300 MB desktop (hiệu chỉnh sau đo) Kiểm thử thiết bị thật

5.2. Bảo mật và quyền riêng tư
Mã Yêu cầu Cách kiểm chứng
NFR-S01 Zero-Upload: không gửi nội dung, tên tệp, thumbnail, mật khẩu qua mạng Tab Network, kiểm thử E2E chặn request
NFR-S02 Công cụ hoạt động khi ngắt mạng sau khi tài nguyên đã tải Kiểm thử offline
NFR-S03 Content Security Policy chặt; khóa phiên bản thư viện, rà lỗ hổng phụ thuộc CI: pnpm audit
NFR-S04 Analytics/log lỗi không chứa dữ liệu tệp Rà payload
NFR-S05 Script quảng cáo chạy cùng trang có thể đọc DOM: không đặt tên tệp vào URL, title; cân nhắc không tải quảng cáo trong trình chỉnh sửa Review mã và thiết kế
NFR-S06 Đặt isEvalSupported = false cho pdfjs và cập nhật thư viện thường xuyên vì tệp PDF là đầu vào không tin cậy Review cấu hình

5.3. SEO đa ngôn ngữ và Core Web Vitals
Mã Yêu cầu Cách kiểm chứng
NFR-SEO01 URL: /en/..., /vi/...; ví dụ /en/compress-pdf và /vi/nen-pdf Sitemap
NFR-SEO02 Mỗi trang có title, description, canonical, Open Graph riêng Lighthouse
NFR-SEO03 hreflang en, vi và x-default trỏ về bản EN Search Console
NFR-SEO04 LCP ≤ 2,5 giây, INP ≤ 200 ms, CLS ≤ 0,1 (bách phân vị 75) PageSpeed Insights
NFR-SEO05 Mỗi trang công cụ có nội dung hướng dẫn, FAQ và dữ liệu có cấu trúc Rà nội dung
NFR-SEO06 Không tự chuyển hướng cưỡng bức theo IP; người dùng tự đổi ngôn ngữ Kiểm thử

5.4. Tương thích, khả dụng và Manifest V3
Mã Yêu cầu Cách kiểm chứng
NFR-C01 Chrome, Edge, Firefox, Safari: 2 phiên bản chính gần nhất; có phương án dự phòng khi thiếu OffscreenCanvas Ma trận kiểm thử
NFR-C02 Responsive từ 360 px đến desktop DevTools và máy thật
NFR-C03 Hỗ trợ bàn phím, nhãn ARIA, tương phản đạt WCAG 2.1 AA axe, Lighthouse
NFR-X01 Manifest V3; không tải và chạy mã từ xa; WASM đóng gói kèm Rà gói build
NFR-X02 CSP của extension_pages cho phép wasm-unsafe-eval khi dùng WASM manifest.json
NFR-X03 Quyền tối thiểu: chỉ “storage”; không xin host_permissions nếu không cần Rà manifest
NFR-X04 Popup đóng khi mất focus: tác vụ xử lý chạy trong trang tab của extension, không chạy trong popup Kiểm thử đóng popup
NFR-X05 Một mục đích rõ ràng (bộ công cụ PDF), mô tả quyền riêng tư trung thực Rà hồ sơ Web Store

5.5. Quy chuẩn Google AdSense
Chính sách của Google không cho phép quảng cáo trên màn hình không có nội dung của nhà xuất bản hoặc dùng cho cảnh báo, điều hướng; quảng cáo cũng không được che nội dung hay nhiều hơn nội dung. Vì vậy:
Mã Quy tắc
NFR-AD01 Khung quảng cáo đặt trước kích thước để tránh xê dịch bố cục, có nhãn “Quảng cáo”.
NFR-AD02 Cách xa nút Chọn tệp, Xử lý, Tải xuống, Donate; không che, không tạo nút giả, không kêu gọi bấm quảng cáo.
NFR-AD03 Không đặt quảng cáo trong modal tiến trình, popup, trang lỗi, trang cảm ơn trống; không đặt trong Extension.
NFR-AD04 Trang kết quả chỉ có quảng cáo khi vẫn có nội dung thực (hướng dẫn, FAQ, thông số).
NFR-AD05 Khuyến nghị bỏ độ trễ giả 3–5 giây. Nếu chủ dự án vẫn muốn thử, để cấu hình được, mặc định 0, cho phép bỏ qua, không gắn quảng cáo vào màn chờ và tự rà chính sách trước khi bật.
NFR-AD06 Hiển thị CMP xin đồng ý cho người dùng ở khu vực yêu cầu (EEA, Anh, Thụy Sĩ); có Privacy Policy.

5.6. Độ tin cậy, bảo trì và kiểm thử
Mã Yêu cầu
NFR-M01 TypeScript strict; core tách khỏi UI; ESLint và Prettier.
NFR-M02 Unit test core (Vitest), độ phủ mục tiêu ≥ 80%; E2E 4 luồng chính (Playwright).
NFR-M03 Bộ tệp kiểm thử: PDF mã hóa, hỏng, nhiều trang, trang xoay, ảnh EXIF, ảnh trong suốt.
NFR-M04 Mọi chuỗi giao diện và thông báo lỗi lấy từ tệp i18n.

5.7. Đặc tả ngắn các Use Case phụ trợ
UC Luồng chính Hậu điều kiện Ngoại lệ
UC-05 Bấm EN/VI → chuyển sang URL tương ứng (Web) hoặc đổi chuỗi (Extension) → lưu lựa chọn Ngôn ngữ được ghi nhớ Thiếu chuỗi: dùng EN
UC-06 Bấm Donate → chọn QR/Momo hoặc cổng quốc tế → mở tab mới Không lưu dữ liệu thanh toán Cổng lỗi: cho chọn kênh khác
UC-07 Mở cài đặt → chọn ngôn ngữ, mức nén, khổ giấy → lưu chrome.storage.local Áp dụng cho lần sau Lưu lỗi: dùng mặc định và báo
UC-08 Bấm “Mở bản Web” → mở tab đúng công cụ, đúng ngôn ngữ; người dùng chọn lại tệp Tệp không bị truyền qua URL Ngoại tuyến: báo cần mạng
UC-09 Vào Web → hỏi đồng ý nếu cần → tải quảng cáo theo lựa chọn Lưu lựa chọn đồng ý Ad blocker: công cụ vẫn chạy bình thường

PHẦN 6: THIẾT KẾ HÌNH DUNG MÀN HÌNH (UI/UX WIREFRAME)
6.1. MH-1: Trang chủ (Home Page)
+----------------------------------------------------------------------------+
| [Logo OmniPDF] Nén | Cắt | Ảnh->PDF | Sửa PDF [EN|VI] [Donate] |
+----------------------------------------------------------------------------+
| |
| Công cụ PDF miễn phí - Tệp không rời khỏi máy bạn |
| |
| [ NÉN PDF ] | [ CẮT PDF ] | [ ẢNH->PDF ] | [ SỬA PDF ] |
| Giảm dung lượng | Tách trang | Ghép ảnh | Ký, thêm chữ |
| |
+----------------------------------------------------------------------------+
| [ QUẢNG CÁO - khung cố định 728x90 ] |
+----------------------------------------------------------------------------+
| Vì sao chọn OmniPDF | Cách dùng | Câu hỏi thường gặp |
+----------------------------------------------------------------------------+
| Privacy Policy | Terms | Liên hệ | Donate (c) OmniPDF |
+----------------------------------------------------------------------------+

Thành phần UI Mô tả / hành vi
Thanh điều hướng Logo, 4 liên kết công cụ; di động thu vào menu
Nút EN/VI Đổi ngôn ngữ, ghi nhớ lựa chọn
Lưới 4 công cụ Thẻ lớn, desktop 4 cột, mobile 1–2 cột
Banner Ads Dưới lưới công cụ, có khoảng cách an toàn
Chân trang Privacy Policy, Terms, liên hệ, Donate

6.2. MH-2: Workspace chung (Nén, Cắt, Ảnh sang PDF)
+----------------------------------------------------------------------------+
| < Trang chủ Ảnh sang PDF [EN|VI] [Donate] |
+----------------------------------------------------------------------------+
| Kéo & thả tệp vào đây [Chọn tệp] | TÙY CHỌN |
| | Khổ giấy: [A4 v] |
| [img1] [img2] [img3] [img4] | Lề: ( )0 (o)Nhỏ ( )Lớn |
| xoay xóa (kéo để đổi thứ tự) | Chất lượng: [Cân bằng v] |
| [img5] [img6] [+ Thêm] | Ước tính: 24 MB |
| | [ TẠO PDF ] |
+----------------------------------------------------------------------------+
| [ QUẢNG CÁO - tách xa nút thao tác ] |
+----------------------------------------------------------------------------+

Thành phần UI Mô tả / hành vi
Vùng kéo-thả Nhấn hoặc dùng bàn phím để mở hộp chọn tệp
Lưới preview Thumbnail, số thứ tự, xoay, xóa, kéo sắp xếp
Thanh tùy chỉnh Đổi theo công cụ: mức nén; khoảng trang/chế độ tách; khổ giấy, lề. Mobile chuyển xuống dưới
Nút chính Vô hiệu khi chưa đủ điều kiện

6.3. MH-3: Trình chỉnh sửa PDF (PDF Editor Workspace)
+----------------------------------------------------------------------------+
| hop-dong.pdf [EN|VI] [ XUẤT PDF ] |
+----------------------------------------------------------------------------+
| [Chọn][Text][Ảnh][Ký][Vẽ][Highlight][Hình] [Undo][Redo] Zoom [-]100%[+]|
| Font [Noto Sans v] Cỡ [14 v] Màu [#000] |
+----------------------------------------------------------------------------+
| TRANG | |
| [1] xoay xóa | +------------------------------------+ |
| [2] xoay xóa | | Nội dung trang PDF | |
| [3] xoay xóa | | [ Hộp văn bản ] | |
| | | ~chữ ký~ | |
| | +------------------------------------+ |
| | < Trang 1 / 3 > |
+----------------------------------------------------------------------------+

Thành phần UI Mô tả / hành vi
Thanh công cụ Text, Image, Signature, Draw, Highlight, Shape, Undo/Redo
Thanh thuộc tính Thay đổi theo đối tượng đang chọn
Cột thumbnail Chuyển trang, xoay, xóa; mobile thành dải ngang
Khung trang Canvas pdfjs và lớp overlay Konva
Bảng ký Modal: vẽ, Xóa, Dùng chữ ký
Nút Xuất Cố định góc trên phải; không đặt quảng cáo trong editor

6.4. MH-4: Xử lý và tải kết quả
+----------------------------------------------------------------------------+
| TRẠNG THÁI 1 - ĐANG XỬ LÝ |
| Đang nén trang 12/40... [##########..........] 50% [Hủy] |
+----------------------------------------------------------------------------+
| TRẠNG THÁI 2 - HOÀN TẤT |
| Trước: 12,4 MB Sau: 4,1 MB Giảm: 66,9% |
| |
| [[TẢI XUỐNG]] |
| Làm tệp khác |
| |
| Thấy hữu ích? Ủng hộ tác giả: [Momo/QR] [BuyMeACoffee] [PayPal] |
+----------------------------------------------------------------------------+
| Mẹo sử dụng và FAQ (nội dung thực) |
+----------------------------------------------------------------------------+
| [ QUẢNG CÁO - cách nút Tải >= 150 px ] |
+----------------------------------------------------------------------------+

Thành phần UI Mô tả / hành vi
Thanh tiến trình Theo tiến độ thật, có nút Hủy
Thông số kết quả Dung lượng, số trang, % giảm
Nút Tải xuống Nổi bật nhất; khả dụng ngay khi xong
Khung Donate Tùy chọn, không chặn tải. VI ưu tiên Momo/QR; EN ưu tiên cổng quốc tế
Quảng cáo Chỉ ở trang kết quả có nội dung, không nằm trong màn tiến trình

6.5. MH-5: Popup Chrome Extension (380 x 500 px)
+----------------------------------------------------------------------------+
| OmniPDF [EN|VI] [Cài đặt] |
+----------------------------------------------------------------------------+
| [ Nén PDF ] [ Cắt PDF ] |
| [ Ảnh -> PDF ] [ Sửa PDF (mở Web) ] |
+----------------------------------------------------------------------------+
| |
| Thả tệp vào đây hoặc [ Chọn tệp ] |
| (mở tab xử lý của extension) |
| |
+----------------------------------------------------------------------------+
| [ Mở bản Web đầy đủ ] |
| [ Donate ] Tệp không rời khỏi thiết bị |
+----------------------------------------------------------------------------+

Thành phần UI Mô tả / hành vi
Chọn nhanh 4 nút; Sửa PDF mở Web
Thả tệp nhanh Việc kéo tệp từ cửa sổ khác có thể làm popup đóng; nút Chọn tệp mở trang tab của extension để chọn và xử lý ổn định
Mở bản Web Đúng ngôn ngữ và công cụ
Donate Mở trang Donate; không có AdSense

PHẦN 7: ĐỀ XUẤT CẤU TRÚC KỸ THUẬT MONOREPO
7.1. Công cụ quản lý
Lựa chọn Ưu điểm Nhược điểm
pnpm + Turborepo (khuyến nghị) Cài nhanh, cache build, cấu hình gọn Thêm một công cụ cần học
pnpm workspaces thuần Đơn giản nhất Không có cache tác vụ
Nx Nhiều tính năng Nặng so với quy mô này

7.2. Cấu trúc thư mục
omnipdf/
|-- apps/
| |-- web/ # Next.js (App Router, static export)
| | |-- app/[locale]/
| | | |-- page.tsx # Trang chủ
| | | |-- [tool]/page.tsx # Nén, Cắt, Ảnh->PDF (slug theo ngôn ngữ)
| | | `-- edit-pdf/page.tsx
|   |   |-- components/  features/  workers/  messages/{en,vi}.json
|   |   `-- public/fonts, wasm
| `-- extension/                # MV3, build bằng WXT
|       |-- entrypoints/{popup,tool,options,background}
|       |-- _locales/{en,vi}/messages.json
|       `-- wxt.config.ts
|-- packages/
| |-- core/
| | |-- src/{compress,split,images-to-pdf,edit}/
| | |-- src/shared/{validate,errors,memory,types}.ts
| | |-- src/index.ts
| | `-- tests/fixtures/
|   |-- ui/                       # Component dùng chung
|   |-- i18n/                     # Khóa chuỗi dùng chung
|   `-- config/ # tsconfig, eslint
|-- e2e/
|-- pnpm-workspace.yaml
|-- turbo.json
`-- package.json

7.3. Thư viện theo tính năng
Tính năng Thư viện Ghi chú
Nền tảng next, react, typescript, tailwindcss, zustand Trạng thái UI gọn
i18n next-intl; chrome.i18n hoặc bộ chuỗi chung EN mặc định
Đọc, render PDF pdfjs-dist Tự host worker
Ghi, sửa PDF pdf-lib (hoặc fork được bảo trì @cantoo/pdf-lib) Đánh giá tình trạng bảo trì trước khi chốt
Nén, giải mã qpdf-wasm (bản build của qpdf) Kiểm tra giấy phép và độ tin cậy gói npm
Font tiếng Việt @pdf-lib/fontkit, Noto Sans Nhúng font dạng subset
Worker comlink Gọi Worker như hàm async
Ảnh sang PDF @dnd-kit/core, @tanstack/react-virtual Kéo-thả, ảo hóa lưới
Edit PDF konva, react-konva Khuyến nghị hơn fabric
Chữ ký, vẽ tay signature_pad hoặc perfect-freehand
ZIP jszip (hoặc fflate) fflate nhỏ, nhanh hơn
Extension wxt Hỗ trợ MV3
Kiểm thử vitest, playwright

So sánh Konva và Fabric.js
Thư viện Ưu điểm Nhược điểm
Konva Tích hợp React tốt, mô hình layer rõ, hiệu năng ổn Sửa chữ trực tiếp phải tự làm ô nhập
Fabric.js Có sẵn sửa chữ trên canvas, nhiều tính năng đối tượng Cần tự bọc cho React, dễ lẫn hai nguồn state

7.4. Hợp đồng giao tiếp của packages/core
export type CompressLevel = 'light' | 'balanced' | 'max';
export type CoreErrorCode =
| 'INVALID_FORMAT' | 'CORRUPTED' | 'PASSWORD_REQUIRED'
| 'WRONG_PASSWORD' | 'OUT_OF_MEMORY' | 'CANCELLED';

export interface JobOptions {
signal?: AbortSignal; // cho phép hủy
onProgress?: (done: number, total: number) => void;
}
export interface PdfCore {
compress(pdf: Uint8Array, level: CompressLevel, o?: JobOptions): Promise<Uint8Array>;
split(pdf: Uint8Array, ranges: [number, number][], o?: JobOptions): Promise<Uint8Array[]>;
imagesToPdf(files: File[], layout: LayoutOptions, o?: JobOptions): Promise<Uint8Array[]>;
applyEdits(pdf: Uint8Array, ops: EditOperation[], o?: JobOptions): Promise<Uint8Array>;
}
// AbortSignal không truyền thẳng qua Worker: lớp điều phối gửi thông điệp hủy
// hoặc terminate Worker khi người dùng bấm Hủy.

7.5. Kế hoạch triển khai
Mốc Nội dung Điều kiện hoàn thành
M0 Khởi tạo monorepo, CI, i18n, layout Build được web và extension
M1 UC-02 Cắt/Tách (đơn giản nhất, làm trước) Đạt AC của UC-02
M2 UC-03 Ảnh sang PDF, đo bộ nhớ Đạt thử 300 và 500 ảnh
M3 UC-01 Nén Đạt AC, thử nhiều loại PDF
M4 UC-04 Chỉnh sửa Đúng tọa độ và tiếng Việt
M5 Extension Đạt NFR-X, gửi duyệt
M6 SEO, AdSense, Donate, Privacy/Terms Core Web Vitals đạt

7.6. Câu lệnh khởi tạo và gợi ý prompt cho Antigravity
mkdir omnipdf && cd omnipdf && git init && pnpm init
mkdir -p apps packages/core/src
printf "packages:\n - apps/_\n - packages/_\n" > pnpm-workspace.yaml
pnpm dlx create-next-app@latest apps/web --ts --tailwind --app --eslint
pnpm dlx wxt@latest init apps/extension
pnpm --dir packages/core init
pnpm --filter ./packages/core add pdf-lib pdfjs-dist jszip

Prompt gợi ý: “Đọc SRS OmniPDF. Chỉ triển khai mốc M0 và M1. Viết logic trong packages/core kèm unit test theo AC của UC-02, sau đó mới làm UI. Không thêm backend, không gửi dữ liệu tệp qua mạng.”
7.7. Các điểm cần chủ dự án quyết định
Câu hỏi Đề xuất
Có giữ màn chờ 3–5 giây không? Không
Hosting nào cho bản có quảng cáo? Hosting tĩnh cho phép thương mại
UC-03 vượt ngân sách: chia phần hay tự viết trình ghi stream? Chia phần ở MVP
Mức nén Tối đa có chấp nhận mất lớp chữ không? Có, kèm xác nhận

— Hết tài liệu —
