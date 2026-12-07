# Quy tắc cho Claude khi làm việc với repo này

Đọc `PROJECT_GUIDE.md` trước khi thêm hoặc sửa trang: file đó mô tả cấu trúc HTML/SCSS/JS và checklist của dự án.

## Git: branch và push

- **Không bao giờ commit hay push thẳng vào `main`** (và không đụng vào `publich` hay branch của người khác).
- Mỗi lần đẩy code lên là một version mới, nằm trên branch riêng tên `hoanglink_vX`:
  - Xem các branch đã có: `git ls-remote --heads origin 'hoanglink_v*'`.
  - Lấy số X lớn nhất hiện có rồi cộng 1. Chưa có branch nào thì bắt đầu từ `hoanglink_v1`.
  - Tạo branch mới từ `main` mới nhất: `git fetch origin && git switch -c hoanglink_vX origin/main`.
  - Push: `git push -u origin hoanglink_vX`.
- Sửa tiếp cho một version **chưa được merge** thì push thêm commit vào chính branch đó. Sau khi version đó đã merge vào `main`, lần đẩy tiếp theo phải tạo branch với số X mới.
- Không force-push, không xoá branch, không tự merge vào `main`, không tự tạo hay merge pull request nếu Linh chưa yêu cầu.

## Phân vai

- Việc của Claude: code, kiểm tra trên máy (mobile và desktop), commit, rồi push lên branch `hoanglink_vX`. Hết.
- Dev review, merge vào `main` và deploy lên website thật.
- Muốn xem thử trước khi merge: chỉ dựng bản test riêng (ví dụ GitHub Pages của một repo test) khi Linh yêu cầu, và không thay đổi cấu hình deploy của repo này.
