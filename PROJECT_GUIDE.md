# Quy uoc du an

Tai lieu nay tong hop tu ma nguon hien co de lam can cu khi them trang. Da bo qua `assets/lib/`, cac thu muc anh va font. Du an hien chua co bo component/template dung chung hoan chinh, nen cac muc ghi ro dau la quy uoc hien co va dau la khuyen nghi.

## 1. Tong quan

- Day la website HTML tinh: trang duoc tao bang file `.html` rieng o thu muc goc; trang dang co la `index.html`.
- Cac file `demo.html` trong `assets/fonts/` la trang thu font, khong phai trang cua website.
- CSS trinh duyet doc la `assets/css/main.css`; SCSS nguon la `assets/scss/` va entry point la `assets/scss/main.scss`.
- JavaScript tuy chinh hien duoc gom trong `assets/js/function-js.js`.
- Khong tim thay `package.json`, quy trinh build tu dong, hay template HTML dung chung. Lenh Sass duoc ghi trong `assets/scss/scss.txt` la lenh watch.

## 2. Them mot trang HTML

1. Tao file trang moi o thu muc goc, dat ten ngan, ro nghia, viet thuong va ngan cach bang dau gach ngang, vi du `about.html`.
2. Dung `index.html` lam mau cho cac khai bao `<head>`, duong dan tuong doi, stylesheet va thu tu nap script. Cap nhat `<title>`, ngon ngu neu can, va metadata cho trang moi.
3. Dat class rieng tren wrapper trang, vi du `<div class="page-wrapper page-about">`, de CSS moi duoc gioi han trong trang do.
4. Dung cac vung ngu nghia (`header`, `main`, `section`, `footer`) va dat `id` cho cac muc can lien ket bang anchor.
5. Kiem tra moi `href`/`src` tren trang moi tu vi tri file HTML. Cac asset hien dung duong dan tuong doi bat dau bang `assets/`.
6. Neu header/footer giong trang khac, hien tai can copy markup va chu dong giu dong bo; chua co include/component tu dong. Sua cac lien ket dang tro den `home.html` hoac `about.html` mau de tro dung trang that.

## 3. SCSS va CSS

- Chinh sua SCSS, khong sua truc tiep `assets/css/main.css` neu thay doi can duoc giu lai trong ma nguon.
- `assets/scss/main.scss` la entry point; file nay import theo nhom: `1-tools`, `2-basics`, `3-modules`, `4-pages`.
- Quy uoc ten file SCSS dang dung: partial bat dau bang `_`, vi du `assets/scss/4-pages/_about.scss`.
- Style cho mot trang moi nen nam trong partial rieng o `assets/scss/4-pages/`, duoc import tu `main.scss`, va duoc scope bang class wrapper trang, vi du `.page-about .about-page { ... }`.
- Chi dat style tai `2-basics/` hoac `3-modules/` khi no thuc su dung chung; module chung nen co class rieng, tranh selector qua rong.
- Dung ham Sass `rem()` cho kich thuoc theo pixel: viet `rem(16px)` thay vi literal `1rem`/`1.25rem`; giu breakpoint media query bang px va `line-height` ti le dang unitless. Ham nay dung baseline 16px. Cac breakpoint Bootstrap da cau hinh: `sm 576px`, `md 768px`, `lg 992px`, `xl 1200px`; trong SCSS co the dung mixin `media-breakpoint-up(md)` nhu cac trang hien tai.
- Co responsive rieng giua mobile va desktop; kiem tra it nhat cac kich thuoc nho hon `768px` va tu `1200px` tro len. Tranh ghi de selector toan cuc nhu `.header`, `.footer`, `.container` trong stylesheet trang.
- Build/watch theo lenh hien co tu thu muc project root:

  ```sh
  sass --watch assets/scss/main.scss assets/css/main.css
  ```

  Lenh nay can Sass CLI duoc cai san. Chua co script build/test duoc khai bao trong repo.

## 4. JavaScript

- `function-js.js` dang duoc nap chung. Cac initializer hien tai chay trong `DOMContentLoaded` va kiem tra selector truoc khi thao tac; giu pattern nay de trang khong dung tinh nang do van chay duoc.
- Hieu ung gan voi markup qua selector/class hoac `data-*` hook. Dat hook ro rang, gioi han truy van trong section khi co the, va them guard khi phan tu hoac thu vien khong ton tai.
- Neu them hanh vi rieng cho trang, tao initializer nho rieng trong `function-js.js`, kiem tra wrapper/selector trang dau tien, roi goi trong `DOMContentLoaded`. Khong dua logic trang vao cac initializer dung chung.
- `body` hien co `data-page="home"`, nhung JS hien tai khong doc gia tri nay de dispatch. Khong xem `data-page` la routing co san; neu can routing theo trang, phai bo sung ro rang va giu tuong thich voi initializer hien tai.
- Cac animation dang dung GSAP/ScrollTrigger; kiem tra `prefers-reduced-motion` cho motion dang ke va goi refresh khi layout phu thuoc resize/tai xong asset neu can.

## 5. Quy uoc markup va kha nang truy cap

- Dung heading theo thu tu, moi trang co mot heading chinh phu hop; noi dung anh trang tri nen co `alt=""`, anh noi dung can `alt` mo ta.
- Nut chi co icon can co ten truy cap (`aria-label`); lien ket ngoai mo tab moi can `rel="noopener noreferrer"`.
- Them `:focus-visible` cho dieu khien tu tao; tranh chi truyen thong tin bang mau sac.
- Video nen co `muted`, `playsinline`, `aria-hidden="true"` neu chi trang tri; dam bao noi dung chinh khong phu thuoc vao video autoplay.
- Giu quy uoc class BEM dang pho bien trong CSS/HTML, vi du `.about__title`, `.footer__links`, va su dung `data-*` cho hook JavaScript thay vi phu thuoc vao class thu muc.

## 6. Diem can can than trong ma nguon hien tai

- `assets/scss/4-pages/_lanhdao.scss` khong duoc import trong `main.scss`, trong khi co cac selector chung lap lai nhu `.header`, `.footer`, `.container`. Khong copy file nay lam mau cho trang moi neu chua xac nhan trang do duoc build/nap.
- Mot so ten selector/thu muc co loi chinh ta cu (`freatured`, `achive`, `compoment`, `pagiantion`). Khi dung lai phai giu dung ten hien tai hoac doi dong bo ca markup, SCSS va JS; khong tu y sua mot phia.
- Cac duong dan tren trang chu co nhieu trang dich chua co trong repo (vi du `about.html`, `home.html`, `project-*.html`). Khi them trang, kiem tra link co tro den file/anchor ton tai.
- File JS chung khoi tao Lenis/GSAP som va cac initializer trang chu chay tren moi trang. Neu trang moi khong can mot thu vien/animation nao, can xem xet va guard tai diem khoi tao truoc khi bo qua script, thay vi them phu thuoc ngam.
- `main.scss` co import footer chung va footer page rieng; selector `.footer` co the bi anh huong boi nhieu lop style. Scope CSS moi theo wrapper trang va kiem tra cascade sau khi build.

## 7. Checklist truoc khi hoan tat

- [ ] Trang moi co title, wrapper/class trang va cac lien ket dung.
- [ ] Moi tai nguyen tuong doi tai duoc khi mo trang moi.
- [ ] SCSS moi duoc import trong `main.scss`; CSS build ra co selector mong doi.
- [ ] Trang hien thi dung tren mobile va desktop, khong tran ngang hay de noi dung bi che.
- [ ] Cac initializer JavaScript khong loi neu section cua trang khong co mat.
- [ ] Kiem tra lien ket, focus bang ban phim, alt text va reduced motion.
- [ ] Thu nghiem tren trinh duyet; repo hien chua co test suite tu dong.