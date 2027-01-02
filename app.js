if (top !== self) { document.documentElement.innerHTML = ''; throw new Error('Tidak bisa dibuka di dalam halaman lain'); }
const MENU = [['dash','DASHBOARD','M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z'],['pembelian','PURCHASE ORDER','M2 5h12v11H2zM14 9h4l4 4v3h-8M6 19a2 2 0 100-4 2 2 0 000 4M18 19a2 2 0 100-4 2 2 0 000 4'],['approval','APPROVAL','M9 3h6v3H9zM15 4.5h4V21H5V4.5h4M8.5 13.5l2.5 2.5 4.5-5'],['beli','PEMBELIAN','M3 4h2.5l2.4 11h10.2L20.5 7H6.3M9.5 20.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3M17 20.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3'],['keluar','BARANG KELUAR','M3 8l8-4.5L19 8v5M3 8v8.5l8 4.5M3 8l8 4.5M11 12.5V21M11 12.5L19 8M14.5 17.5H22M19 14.5l3 3-3 3'],['pemakaian','PEMAKAIAN','M14.5 6.5a4.5 4.5 0 016-4l-3 3 1 2 2 1 3-3a4.5 4.5 0 01-6 6L8 21l-4-4z'],['opname','STOCK OPNAME','M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.5v2.5H14zM20 14v2.5M14 20h2.5M19.5 19.5h.5'],['harian','KM/HM HARIAN','M4.5 19a9.5 9.5 0 1115 0M12 14l4.5-5M12 14.5v.01M5 14h1.5M17.5 14H19M12 6v1.5'],['stok','PERBANDINGAN STOK','M10 17a7 7 0 100-14 7 7 0 000 14M15.5 15.5L21 21'],['harga','PERBANDINGAN HARGA','M12 3v18M5 7h14M5 7l-3 7h6zM19 7l-3 7h6zM8 21h8'],['akun','AKUN','M12 11a4 4 0 100-8 4 4 0 000 8M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7']];
/* Menu dikelompokkan per divisi. Divisi baru cukup ditambah satu baris. */
const KELOMPOK = [['', ['dash']], ['Supply Chain Management', ['pembelian', 'approval', 'beli', 'harga', 'stok']], ['Warehouse', ['keluar', 'opname']], ['Maintenance & Repair', ['pemakaian', 'harian']], ['Pengaturan', ['akun']]];
/* Dua perusahaan dengan menu masing-masing. */
const USAHA = {
  wln: {nama: 'PT Wiguna Lestari Nusa', kode: 'WLN', menu: ['dash', 'pembelian', 'approval', 'keluar', 'pemakaian', 'opname', 'harian', 'stok', 'harga']},
  bku: {nama: 'PT Berkat Karya Utama', kode: 'BKU', menu: ['dash', 'beli', 'keluar', 'pemakaian', 'opname', 'harian', 'stok', 'harga']}
};
let usaha = 'wln';
const $ = (q, p) => (p || document).querySelector(q);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Web di GitHub memanggil server lewat alamat di config.js. Tanpa cookie, jadi tidak pernah meminta akun Google. */
if ('SCM_SERVER' in window) ['https://script.google.com', 'https://script.googleusercontent.com'].forEach(h => { const l = document.createElement('link'); l.rel = 'preconnect'; l.href = h; l.crossOrigin = 'anonymous'; document.head.append(l); });      // sambungan disiapkan sebelum login
const SERVER = window.SCM_SERVER || '', DI_GITHUB = 'SCM_SERVER' in window;
/* Perintah yang aman diulang: hanya membaca data, masuk, atau kiriman bernomor. Google membatasi jumlah proses bersamaan, jadi saat ramai
 * permintaan yang ditolak dicoba lagi sebentar kemudian dengan jeda acak. */
const AMAN = new Set(['masuk', 'info', 'semua', 'segarkan', 'getDashboard', 'getAcuan', 'getHarian', 'getForm', 'getBarang', 'nomorKode', 'awalPO', 'daftarPO', 'lihatPO', 'lihatBanyakPO', 'lampiranPO', 'rincianPO', 'cariPemakaian', 'daftarAkun']);
const jedaMs = ms => new Promise(r => setTimeout(r, ms));
async function kirimServer(fn, a) {
  let r;
  if (!/^https:/.test(SERVER)) throw new Error('Alamat server belum diisi di config.js.');
  for (let n = 0, ulang = AMAN.has(fn === 'panggil' ? a[1] : fn) ? 4 : 0; ; n++) {
    try { r = await (await fetch(SERVER, {method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', body: JSON.stringify({f: fn, a: a})})).json(); break; }
    catch (e) { if (n >= ulang || navigator.onLine === false) throw new Error('Tidak tersambung ke server. Periksa internet, lalu coba lagi.'); await jedaMs(500 * 2 ** n * (.6 + Math.random() * .8)); }
  }
  if (r.t) { const g = r.t - Date.now(); GESER_JAM = Math.abs(g) > 9e4 ? g : 0; }      // jam perangkat yang keliru dikoreksi
  if ('er' in r) throw new Error(r.er);
  return r.ok;
}
const panggilServer = (fn, ...a) => DI_GITHUB ? kirimServer(fn, a) : new Promise((ok, no) =>
  google.script.run.withSuccessHandler(ok).withFailureHandler(e => no(new Error(String(e.message || e).replace(/^Error:\s*/, ''))))[fn](...a));
/* Semua permintaan membawa tanda masuk. Bila sudah tidak berlaku, halaman masuk ditampilkan. */
/* Jawaban untuk perusahaan yang sudah tidak dibuka diabaikan. */
const api = (fn, ...a) => { const t = saya && saya.token, u = usaha; return panggilServer('panggil', t, fn, a, u).then(x => { if (u !== usaha) throw new Error(''); return x; }, e => { if (u !== usaha) throw new Error(''); throw e; }).catch(e => { if (e.message === 'MASUK' && saya && saya.token === t) keluar('Silakan masuk lagi.'); throw e; }); };
let ADA_ADMIN = /*ADMIN*/true, saya = null;
const LOGO = {wln: /*LOGO*/'' || 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBAUEBAYFBQUGBgYHCQ4JCQgICRINDQoOFRIWFhUSFBQXGiEcFxgfGRQUHScdHyIjJSUlFhwpLCgkKyEkJST/2wBDAQYGBgkICREJCREkGBQYJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCT/wAARCADnAOoDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD6pooooAKKKKACiiigAoooJCgkkADkk9qACiub1vx3pWlRSCGeO6uUziJG71x9r4p8VeMvMgt7SWxiJIDrkcUBY9Nu7+1sUL3M6RqPU/0rm734neG7J2Rrp2YHHypwawE+Hmo20L3Wp6y0qINzKSeBW5onhjwzf2azLaw3DdCx5oGUZPilDOT/AGfamX03A1Rn8aeMZ3LWekJsPQbf8a7i38PaRbcQ2MKY9FrhtV+I/wDY/i230WO32pK+3OKAGf8ACVfEE9NGT/vkUo8WePUOZdIjA9lFegavff2fpdzdg8xxlhXzxB8fPFk9zc/ZNFkureKXZuC54zSBanp7/EzU7N0W+0yKIHrgN/jWjF8WfDzMFneaFj225rMtfEtlfaDHrGu6eIGC7ijDFcza/FfwHqmpLaXOkxQq7bFkx1NAHrWm+JdJ1ZQbS9jckZwflI/OtOuC1LwJYzW63dlqAsYXAZWBx1rNisPFHheP7TY6hLqluMnYG3A/hTA9PorhdB+JqXDmHW7J9NccCRvun6j867SzvbbUIBPaTxzxHo0bAj/9dAiaiiigAooooAKKKKACiiigAooooAKKKKACiiuK8ZeOhYbtL0cibUn+X5edn/16AN/X/E+n+HrZpbqUFx0iU/Ma4KXWPEXjifOnTfYbAfe38cUun+Am8hte8RXLtIo3+VnipLXVtM8a6JqWnaFJ9nuoVIUIcEkUhmhD4U8N+GIRqV8/2iZur5yM1leOPFV5pXhs6noFxCYVblExnFcf4F1aXVf7R8HeIJnW4hVvLZ+pNeU3t14k0LU73RFeSeFnOxW6YoHY+nNL8RJ4o+HEt08w88wkSDPINeUfB/4mPpniq40jUJG+ys5VCx4zXP8Aww8WvYaXq2nak8kcjghVPArjpdN1TUdSzpEMnmwuX3AdeaB2PuJJEdRIrgqwBHNeD/EjZafEfSn3qA0gyfxrtvhPfahregKuq70nhATmuQ+Nnw/17V9QtbrQlZ5IznI7UErc9J8eahFD4VuWS4Ri0RAwRzxXzz8LdT1ldTubWIRm0eXLFl966HS/CHxBvLaW31JZChTCg1h6T4I+IPh+5dLeyPlvJndjtmgaPXvi3oj6v4LVLKVUlCcqnVuK8h8C+H/DviiO30G7ia21S1l3NI/GcGu1+IkHinSNL0u8tVkkdADNHXJ/D7Qta8X+NxqNxbtZop+YqMZoBbHrPxT0u5t/AixWd35a26BQd3XivJfhl4p8dx6rb2gkMlluwS3IxXZ/HHVdq2nhi0mcyyYzg8muy8K6JpXg3wbbXWo7FdI9zM3XNAdDZ8RaboN3YxvrhjQsAMg4ya5WTw7rehYvvDF1tsh8xQnO4fTvXkXi3x9c+OPF9tpljM4sI5gAwPXmvefEOq2fgvwnBd3MxxHEoCk/e45oFYf4Y+I1lqsn2LUAbO8QAEycK5/pXY14hoWv+FPijujWX7FeD7m3gsa39F8Rap4Bu/7M15Xk0xjiCc9U5/l7f/XyBY9QoqO2uYbyCO4t5FkikG5XXoRUlMQUUUUAFFFFABRRRQAUUVxPj3xbLZAaNpbbr+fglf4R6UAQeNPGkzTf2HoQM1zL8kkqH/V1jarFZ/Czw5JrOpAXmoyjh25IarcdpF8PdBk1y4iN3euN0gxkg1zPjzWbX4r+BoptObbc2z75Ie/5Uhj/AIbfEO+8Ri5l8RxmPT5MhWfgYrndZV/hp4zj1vRW83S7l90hU5ABqtYX0XifwpJo0U0envbLtbcdpJFZ/wAP/Ekc17L4Q1pftsbHYkg5xQMt/FPxToTahp3iLQblftk7qJVTr71ra14XvtV1bSvEFnamRDGpkUDrWzZ/s46bDqYu2cvbg71QnoeteraX9h0fTBEzRokIwAfSmk27IUpKKuzidS+EOmeIbS2u4Yls52AMgAxmun8N+A9H8NWv/HvE0mMM5HWsrX/ipp2nhorf5nHQivPdV+J2sXzMsUpVDXrYbJcRW1tZeZ4GN4jwmH91Pmfke6WMNhFuFmsS567Kg1PXrLScfapQmema8P8ADPxA1DTNRV7mVnhJ5Ferahp+m+PNI8yNx5pXjB6GniMseFqJVvhfVE4TOljqUnh1766MnPj/AEcf8vCfnTo/HejPwblB+NeE+I/D154evXgm37QeGrI3sOjt+dezDIMPUipQm7M+eqcV4ulNwqU0mj6MvNe0PUpIopLiORD1BrU0630qA5sEgQnulfMcV1PCwZJXyPetey8Z6xYkGOduPWsKvDb/AOXc/vOmhxin/Fp/ceu6x8M7bWfF0WvzyAmLohrz/wCMGleKtfn+y6bHKLSPjYucMK1tC+L00TKuoZYd69E0bxhpmtoDFIik9mNeLissr4f446dz6TBZ1hcVpTlr2Z8tfDTS2tvGEkGo25tzaHedw64rY8f/ABJ/4SjxXFbOD/ZNt8jjscV7l4r+HNnrEv2zTVSG6lOJHU9RXj3jz4cwaZqsGjW0LYmw8kuOPfmvPPWTuZvhLTINT8W2t7ocXkWVu4MjrwMV7QPGmi+Mtcl8MG2W6VVwJcZ2t615hqd/aaJp9t4V8Jx77yfCTyL2NeqfDD4bweEbFbq5HmajKNzuetAMzYr3UvhhqQt7nzLzRpm5I/5Ze49/bv8AqPS7O8t9QtYrq1lWaCVdyOvQis7xNbaffaVJbagyBHHAY85rg9D1C7+HuoxWV4zPpN242MckRZ/i/wA9aYtz1OikR1kRXRlZGAKspyCPUUtAgooooAKKKbJIsUbSOwVEBZiewFAGP4s8SQeGtLa4kYCV/kiX1auO8HaDKY7jWtV5vHBaHf6dqp3M/wDwnXi6eKZs6fZDdH6EisHxl8UEvbGbRwTp8lvlEl6ZxxSGVbH4h3+l+LbnSfFEaNYXTFU3cgCofGHg6/8AA96PE3hYm4sJ/mliXlQDXjs1xf8Ai/UGtPtTTzxNiN89a9u+EvijV7SN/DHia0Y2zLtDuO1BWxU0nwT4d+KMAvLC7ks7z/lrGhx81d74F+DGkeDpvtTHz7jrvfkit7w54N0XwvNLdWBSNZTuOKw/H3xFi02NrSxcPIeCwPSunC4WpiJqFNHFjcdSwlN1Kr0NrxV46sNAhaNZQ04GAK8X1rxhqGrSPmVkRj0BrJvb241CZpriRnYnPJqvX2+Ayqlhldq8u5+Z5pn1fGNpO0e3+YrMznLEsfU0lFFeqeEFdR4M8ZXPh28RTITAxwwPauXorKtRhVg4TV0zbD4ipQqKpTdmj6Hv9P0vx7o3mJtLlcgjrmvEPEfhu78P3jwzxsFz8prS8F+NLnw3eIHYtAxwVJ6V65qVnpHjjSN6vGZCuQ3cV85GdTK6nLLWm/wPsJ06OeUeeGlaO/mfPNFa/iLw/NoV48TAlAeGxWRX0tOpGpFSi7pnxlWlOlNwmrNB+FT2t9c2TiSGZlIPQGoKD0qmk9GTGTTuj3n4aa/c6vp+24JOwda6PUtLsNdhkVghkxt39xXC/CSeNNOnDvg7Diufk8bXegeJpD5hkg8zlc18TXy518TUjS0t0P0rC5usLg6M6+vNpc7Xwh8K9N8ManPqBP2iaU5BfnbWx4u8b6T4Psnub6ddwHyoOuataT4gstdsBLDModl5GeRXlPiD4atfatqOra3qRlsVQtHEx4rxJwlBuMlqfTU6kakVOLumcZD8TNS+IfjdIfMMFgjZHOARXrlx4i8PeKLQ+HIn827RQqtjOD9a+Y9B0nU9Y165i0dHgto5SvnDjC5r2TS9T8N/C2z+1LOmoau45GckGoRo0d94C12bTL5/CepEBoATbytwW5+779SR+XpXf15Lql1c+MNAtPEllC1lfQMHZl4bAr0Pwr4ig8T6PHfwld2THKq5wrjqOfqD+NMRr0UUUCCuR+JGrpa6OdNRyLi9G1QPTP8Aj/KuuryzV7yLxR4rMofMGmucntgUAdJ4C8KJpWgRLdoTcvksx6kUmvfC3w14hDG5tcSN/EDXG+HvjRJq/wAQpdBAjWyjG1XzxmvYEdXGUdWB7jmgZ89638A77QdSXVdAkASI7tmeTXq/hbT4NX0mE6lahbuMYJxgmuuIyDnkemKyfEGu2nhuy+0zBUB9Biqp05TkoxWrM6tWNOLnN2SOe8dXMlhZfZNPglMpGARXj8/h7WLiVpZLeVmY85FeoN8WtLc5kiR/QkUn/C19G/594vyr6fA/WsJDljR17nxWZrBY+pzzxFl0R5YfDGqAZ+yyflTF8Oak4JW1kOPavVz8VdFKMPs8fI9Khs/ihosKMGt4+T6V2/2hjf8AnyeZ/ZOW/wDQQeX/APCN6p/z6y/lSf8ACOamP+XWT8q9cg+Jui3MqxR2qM7dMCu0sUt7y2WY2sa7hnG0VhWzqvR/iUrHVhuHMLib+xrXt5Hzd/wj2pf8+sn5Uf8ACP6l/wA+sn5V9M/YrX/n3j/75FH2G0/54Rf98isP9ZZfyHV/qbH/AJ+fgfMv9gaj/wA+sn5V0vg++1TQbtUngma3J5GDXun2C0/594v++RQdPsz/AMu8X/fNZVs/VaDhOndM3w/CssPUVSlVs15HL6/oNj4msIisWySQcZFeM+J/DN14dvmhlQ7Ozdq+h7xFjmhCYUA9BVXxL4ZtPEdk0MyDeB8rY5zXLlmaPDT5ZfA/wO3OcjjjafPH+Iuvc+Z6D0ra8S+Gbvw7evDNG2zPyn2rFPSvuKdSNSKlF3TPzOrRnSm4TVmj1z4SW8U1lcb88Ia8+8YKE1udV6bjXofwdP8AolyP9g1554x5124/3zXiYP8A3+qfSZh/yKqHqybwl4jk0W+QO7eSx+YZr2DWNIg8baJALKQLGxG/B6ivn6vRvhb4vaxvBY3UhELcLmpzrLVVh7amveX4mnDecuhUWHqv3Xt5M5j4mX9j8PZYvDehIkNzcYDyH1Navhrwb4S8PaTFr/iW9jvLtxu8vdnmum+Lnwlg8asmq27YukAKkVyfhj4Q2TvGdd1aRvK58stkcV8UfpKasbHhvx5/wkury6Xpemyx6fJ+7B28YroPC/l+B/GB0EgiDUBuBPZ/4e3uR+PtXH6z8T7fwlfnR/C+nwym2GXcLzgVoJ4ri8beHx4lhPl6haOBlDgqR6UBY9roqlomojVtItL75czxKzBQQA2PmAz6HIq7TJKOu6gNL0i6vD/yzTjnGCeAf1rzrw34XuNR0bVpoG2yXwO1vrXSfE+58vw4YR96Vxj8P/115t488e3ng/QtK07SbhIrm5AGSelIaM7TP2cNTjSS7XUjBeMxYPu5NItz4/8AhxcDdHPqUKtjuazYfiV4w8GXVpNrWopdQXLgBVbPWvo3SrxNa0u2u2hBSZA2GGaBsy/BfiS68RaUt5fWhtXxkqRivLvin4kbUdTawR8xRnsa9Z8T3kWj6HcNGoQ7TgDivnC9unvbqSdySWY19Nw9hVKbrS6bHxfFuOcKccNHrq/QgwvoaML6UUV9efn1w2r6VJb2r3Uywwxl3Y4wKW3tpbqURQoXZuMCvZPhz4ChsYFvr1A0x5APauHHY+GFhzS36I9PK8rq46pyQ26sb8P/AIcQWUaX2oR7pCMhW7V6K7w2kO44RFFE00drEXchVUdK4DxL4nkvZGggYiMccV+X57nypJ1azvJ7I/U8FgaWDpKnSX/BLOu+L3acx2xwq8ZFZQ8UXw/5aN+dY4BJ4+ZjV200e7vPuxMPwr8znmONxNRyjJ3fRHVctjxRfD/lo3507/hKr3/no3509fB18wzVe58NXtsCShatZf2nBc0uawakq+KLkzJI7E7T0ru9F1qHVYFYMBIOq15ZJG8LYkUoferOm6lPptwssTEDPNbZbntfDVf3zbi9wTPRPEnhq18Q2bwzIvmY+V8dK8C8UeGLrw9ePHIh8rPytivoPRdbg1a3VlYBx1FQ+JfDdr4isXhmRfMx8rV+vZLnSppNO8GeDneSQxsOeGk1+JwfwcP+j3Q/2DXn3jEj+3bj/fNes+BPDdx4cur2GUHZtODXkvjD/kO3H++a+iwE41MbUnB3TSPmM0pTpZbRpzVmmzFqSCZreeOVCQUOajo7V71rnyidndH0F4Y8QHXPCjyRsPOjjK/jivAR4g8QaJr+pHUA7xux8sGu1+G2uyWdyLHd+7c9KvfGZLbR4oNQNp5iDBYqtfnua4X6viHFbPVH65kOO+t4SMnutGcx8PvAt/4kvNQ1Oe0MQuIyqsfeu3+HHwmm8MaNqNpcvkTuzKprg9O+Pw0TTUaFFEA4CAc12Hg742Xniy7EKadNGrD7204rzT2Xc7H4Zam89tqWmSBv9AnAUls/K2eAO3Kk/jXa15v4RgfSPGsqyJzqEbjrjBHzZ/8AHcfjXpFMTPO/iXcM+sabYZJWRd238T/hWf4r+Cmn+MLS1nlndZ4QCuO1T+MwZ/iHpcZJKhQAPSvShthiBJCqo5J7UAfNHib4D+JZJY3tS9wtucoGOeld78O9W8f217BpWtaeI7OIBQ+3tXp8WuadNMYY7uJpPQGroweeDSsFzzf4v6u1raJbKfvjmvF69C+L94ZtRSPP3TXntfoOT0lTwsfM/JuIa7q42fZaBU1paTXs6wQIWdjgYpbKym1C4WCBC7scYAr2nwX4Js/DNj/aOpbfMxu+b+Gtcdj4YWF3q3sjDK8rqY2pZaRW77B4B+H0Oj23229TdcMudp7V19rcxWlrJJIQqKelWLK+h1G2M0DBo+gIrkfEty0VvJGHwCelfnea42s4zryV5JbH6jg8PQwlBQpbfmUPEfiWTUJDFE2IxxxWBHG0rhVBLNTAcDNdJ4ft4NPjOo3gHlAZGa/KKMMRmuLUW7yl+COmUklzPY1vD3hFERbi7Hz9QK6uO3ihUKkagD2rD03xlp+pRNJC6lVOODWo+pwpEshIw3Sv0ahg8Pl6dFKzW99x0qkKkVKDui3wO1IyK3VAfwrnL/x3punzrDLIoYnHWtK0122vHRY2BLDIrvqpU4RnPRS28yYV6c5OEXdozPFHh6HUAnlqFlPQDvXnepRz6PeG3vEKr2NemavrUFtMrEgeX1Nc9r9xpvje1khsyrXEI3EjrXP/AGVg8xjJVIaLTmW6ZxY6Tp+9SlafbuYGmanLp8yzQv8AL6CvStF1uHVYAQwEmORXiFhfPa3MlpMfuHbk12Xhid01CLy3IViM18s8Pi8gxqw1T3qctmXgMfDFQ5o79V2PTJwPJlIGDtPP4V82eL/+Q3P/ALxr6Un/AOPeT/cP8q+a/F3/ACGp/wDeNfq/Df8AEn6HznGP8Kn6mNRRSqpZgqgknoPWvrz8/L+h3TWepwyrnhh0r2L4gWV5rvgVYLG1WeaaPAyMkcVzHgj4dySQrqd8u0A5VD3r1+0jSO1jRVAVV4HpXxWf4mlVqKMNWtz9I4VwdehRc6uilsj57+Hv7PLXUIl8SIUCvuCY617vo/hvS9Cto7ezsoUCDG4IMmsb4i+OY/A+jteugckHArm/hX8WV8bM8TptYtxXz59Y7s0vFJe08eaC0RKB5lUlTjgnBH5E139ee/EUtHr2jyoSrK2QwOCDmvQqYjzTxUf+Lk6b/uj+Vdh4ya5Tw/dNa53hDwK4rx1MLL4gaXLICAUDA+o6f0Nd/Pq9gtiZrhh5OOcigZ8neGtW8Tt43EYE4XzeQc9M19daeZPsEJl+/sGa4rS7rwLNq7XNmqC6J5yMDNdoL+3I4bjHFJA2eD/EyQya04PYmuXsbGfUbhILdC7Mccdq63x1aPqPiFo7dGYs3pXdeD/DuleE7D+0L4r55XOG7V919fhhcLDrJrRH5h/ZVTHY6pfSKerJPB3gyy8J2A1DUtnn43At2rjPH3xBl1edrOycrCDg471H49+IE2tTNaWjlbcHGRXCA/MO/PWlgMBOc/rOK1k9l2KzTNadOn9SwWkFu+59D/DwY8LQ4JOQetc945l8mNm963Ph/dwp4ZhQk5xXN/ESRRCy9z0r5p0o1cZOnLZtpn1tWbhlcZLdJGLasJ4EI5zXWeKLdYvAvHHy9q870PUvIdY5TxmvSvEFxBeeCWRDkhO1fJZPktTK85lCa93eL8rl08XHF4GTjvbU4r4fWw/sG4k3HO+u/nOdPtuvSvPPAF4o0i6tAf3m/pXYNq8bxQW2DuQYNTxhJU8zrc/2oq3mXkLX1KnY878eQD+17dtzDLgV6NoEYgvbMAnmMV5l44vkl1yFFI+RwT+degaZqkYa1u15jRACRXtcSRlDKMFKa0jy38jzsolF4/EW7k/iZfMF2MnvXO/B+ILr96mSQwI5rU13UkmtbqfopHGazvg86DVbu6fIQg4NVwrK+W4qotpS08zbMLSzLDpb6mP4xslsdbmCcbnJrb8C3gnvooyeVIrL8eXMdzrUjRnIDGjwLOsGrxlzxur2c4y2OOwMeZe9GzR4+DxH1fMGo/C3Y9zm/wCPaT/cP8q+a/F3/Ian/wB419GTX8Bt5Dk/cPb2r5z8U/vtbmEYJJY4Ars4b+OfodPGP8Kn6mQqM7hVG5j0Ar1D4dfDnzimpanHmPqqGmfD3wPbl1v9TUjHKhhXUeMfH9loFmbawZTPjbtA6V2Y/MJ1p/VcLq+rPOyrKaeHp/XcdolsiXx14wtPD2n/AGOBlM3AUKelXfAWqXGq6Z5tw2TjivANS1G41O5aeeQszNnk9K9v+GtzFDoqh8g4FcWYZdDCYRdZN6s9LKc3qY7HvpBLREnxN8EP410n7IhwRXPfDD4TS+C5/OkPOa6nxx4ku9I0tbjTV3yA8j2rl/CvxVv9a1NLOW3wvRjtr5o+z1NT4kf8hXSvr/WvQK84+IFwl14i0a2iBaR5Aqr0ySeK9HpiPO/ijZBb3T9SZciMbM/iT/Wrvia1+2eE4Ly3GFRAzKO9XPiZa/aPDMsgUlomB47D/OKi0lm1LwKsMfLiPaRQM82trqx1aO3g061EF2kmHI6mva9Ns0jsIFkQFwgBJrwjRR/YHiFTLwzyY5+tfQFtIJbaJx0ZQaSBmTd6do+ls+oXMaBl5BNeQePvHB1u5a2tPkhU4yO9dv8AFyO8Onq0DkR4+bFeI+vfmvr8kwcJxWIm7vp5H5/xLmNSnN4SmuWO78wpR94UlKPvCvpj4o+hfh9BE3hiAlATjrXLfEUL5Teo6V1fw948KxfQ/wAqTWPDcev6dMv/AC25wa/P/aRp42UpbXZ+sSoTrZZGnDflR4cpOwEdc16x4BvLXWdGm0yYBpNhAzXm2q6RcaPdNDMhAU8E1JoGtT6FfpcQsRz81e5iqCxFO8d90z5LL8S8HX99abNC3FteeBPFDSPCzW7ydMcYzXpPiG8s7PwwNUitwJZlyOOlacB0TxzZxyTqhlXGRxnNa9x4es7qxSxkTMCDAFeLjq1DETpyxNP3o7n0+CwFSlCosPO8JfD5M+f9P8Jap4s8/UPLdVGSDjrXT/DPUmTUH0DUICSDwSK9i0/SrXS7X7NbRBY+49aox+FNNh1L+0YoQs3cit8TmlLFU50a0Lxe3kY4bIamGnCtTn732vM8n+J98z3y6Rp8JXnBCjrXZeE9Jt/CXhJri8jCTOmeevStbWdC0i31BNTugu8HPzVwvj3xiNWk+xWxxCvHFLDuNWjDCYePLBbk4mP1OrUxdaV5vSK7HIahcm7vp5T0LEitTweobW7cEZG4VixxvM6oilmPGBXqPgDwQ9rsvrsc9VBr1cXWhSpO54GXYepiMQnFdbs76S1iNs6iMZKEfpXCaF8PYn1eXUr5BsDZCGvQyQoyTgDvXnXj/wCIkenRvY2DgzHgsDXz+X+3k3Sofa3Pss2+qwjGvido7LuyTxz430/RLVrGyVGkIx8v8NeL3l3JeztNMxZmOeTTbq6mvJ2mmcs7HJzUVfaYDAQwsLLfqz83zTNauOqXlpFbIci73RfVq+jPBWnQweH7ZjGMsozXz/otqbvUoYgM5YV9K6LB9n0m2i6YQV4/EdX3YU/mfRcHUHzzqv0Of+IiQQ6GWJEeD+dcZ8NrjT7vVdiQAOO+Otavxk1JX01bCLJlJ6DtUfwe8OLY2zXdx8023IPpXyJ990NDxHaC9+IGiJAgLQyCRuey/Mf0Br0CvO/CMz63451C6kDlbJWCsOgY8AH8N35V6JTBlXVbFdS064tHGRImPx6j9a4T4aamzX+o6VLwISQoP1r0WvMvEUf/AAinjG2urddsd6+WwMAZNAHI/Ei1dPEka2ylWjfca9f8Hai2o6LAzkFkUKcVz/xC0GzvrQX4dYiy/wCsFYXw41mLTNQGlrefaFc9c9KQHe+L9OGpaHcJjLBTivnC6t3tLiSFxghq+qG2SgocMCMEV4T8T/Dj6Zqz3iJiFzxxX0/D2KUZOhLrsfFcW4FyhHEx6aM4elHUUlKOor64/Pz6C8Ezi18GrMeiqSa0fCut22sQSmBwSrYIrH8LjPgFx/0zNeTeH/FN14b1maSN28oyHcufevio5d9blWcfiT0P0meb/UYYdTXuyjqe2+K/Clvr9o3yBZgOCB1rxTV9IuNHu3t50IweDXuvh3xFa+ILNJoXUvjlc9Kq+KvClt4gtW+ULMBw2Otc+Dxk8NP2VXb8jpzLLaeNp+3w/wAX5nimmaxdaTMssEhGP4RXe6R8VHKql2oGO9cNqeg3umXLwvC2AcA461SNncHrE35V7dXD0a6vJXPlsPjMThJOMG15HsqfErSyvLjNUNR+KNtEh+zYZq8o+xTf88mo+yTD/lm1c0cqw6dzunn+LkrbG34h8Y32vPiRiijoBWHHFJcShEBZ2OBipIrK4mkWJY2LN0GK9T8DeA47JFvb1AXPIUjpW9atSwtPT7jkw2GxGYVtXfu2R+BvAQtlS9v0+fqFNeg5SGPPCIood44IizkJGo6+leV/EH4jYD2Onv6gsDXg06dbMK1l/wAMfXVKmGynD6/8Fss/ED4jraK9hp7gueCRXkE88lxK0srF2Y5JNJLLJPIZJGLOTkk0yvtcFgqeFhyw36s/N8yzKrjqnPU26LsFHainxRNNKkSjJc4rtueclc7H4c6NJd3q3mzMaHrXuonitrZGkYKoFcp4M0BdD8NgOuHk56VpeJl3aHuEuyRV+Vc/er8+zbFfWMQ2tloj9ZyDA/VcJGMt3qzzHx5fm58QlrUiTecYPau50lm8N+DHu5T87L/OvLbfRLvxJq6pFMY543yVrtfEN9czWtr4Sxm5kKqBnGa8s9w6L4aaV9l0y61Jg3mahLv6jBVcgH8y36V2NVtMsU0zTrayjIKwRLHkLjdgcnHv1/GrNMkK5vx7on9raJLJEmbq3UvGQOa6SggEEEZB7UAcB4UkTxT4VbSNSbN3GCCM8iuWtfhreaNqEl7a3Hk7W4LHtWtr8M3gPxaNaj3Gzu22FR0Geta/juG/1fTrefTnIgkUM5Q0hmj4b8RQ5FpdTL5/TOetWvGfh2PxFpLxEAsoLA158iaN9psNt0wuISPM56163aTRz20bxNuQr1rWlVlTmpx3RjiKMa1N05rRny7qNjJp13JbyqVKnAzVcdR9a9o+JXgVdRibULRMSKMkDvXjUkLwTGOVSrqeQa/QsBjYYqmprfqfkma5bPA1nCW3RnvHhb/kQn/65mvCbr/j9uf98/zr3fwr/wAiE/8A1zNeD3X/AB+3P++f5152T/xq3qexxD/u+G/wmx4W8U3Xhy8WSN28rPzLXvnhzxHa+IbJJ4XG/HK55r5mrc8L+KLrw5epLE5MZPzL2xW2aZXHEx54aSX4nNkeeTwUvZ1NYP8AA+iLzSLK+YNPCrNVY+F9KP8Ay7Cm+HPElp4hs0mgdS+PmHvWR4p8X3XhyTLQ5jPfFfIU6Nd1PYx0fY/QK1fCql9Ykk4vrY2D4U0o/wDLsKb/AMIlpP8Az7CuH/4XHH/cX8qP+FyRf3F/Kuz+zsd2f3nnf2vlfdfcdhN4a021u4ZIoAGzXQfdHC8DsK8puPi5FLIjAAbasf8AC44P7q/lUSyvGS+KNzWGeZdBWhJIs+PtW1i6LWWnQyhDwSBXmcng7WZHLvBIWPUkV6F/wt+yJy1vGT64pf8Ahb9kf+XaP8q9jCyxeGhyU6J8/jo4DGVHUq4j/gHnX/CF6v8A8+z/AJUf8IVq/wDz7v8AlXo3/C3rD/n2j/Kl/wCFvWH/AD7x/lXT9dx//Po4/wCzcq/5/nnI8Fav3t3/ACrqvAHw/uH1MT38ZEacgEV2vhzxvH4iuPLgtF2dziuyVFX7qBfoK87G5xiYxdKceVs9fLeHsHOUa9OfMkZmtX9rpdhiRlG0ABe9eY+O/EF5qUEM1jIUSHqvrXQ/FLTry6thc6c+6dB/q89RXHeG4B4iubexkV1mBxMCOK+ZZ9mlY2fhfaost3rt2wV1QnB71qeCYR4u8R3Hie4jIS1YxQgjgt69Ow5+pFZ3iq0itru10Hw9IWu3YLKoOBgnvXpOiaPb6FpsVjbKAqcswUAux6k/59KAL1FFFMQUUUUAZ2vaJb69p0lpcIpyMoSPutXBeENXuNAvZvDessSshIjLdhXp1cv438IjX7X7RaYjv4h8jjgmgZwPi3wlLoN9JdW8ZlimOd4/hrT8DeP47OT+zNTby4hwkrdzV/wr4kTU4X8Pa0BHcRgpuk/i+lch4m8CXTaq0fzLaqdyOOKQz2yGeG+g3IQ8TdPevNviB8Ohcbr/AE9MN1KgVL4H8VxaSV0e+uFkforZ6V6Ojxzx5RlkU+hzXXhMZUw0+eDODH5fSxlN06qOT8NwS2/giSKZCjrGQQfpXgl4MX1z/vn+dfUN9bCSwnhiAUshAxXzlrvh2/029naSFmUuTuA96+jyLERnUqNuzbufH8UYSdOlRUVdRVrmLRQeDg8Givpz4g3PDHii68O3iSRufKzyua9stLrS/HekbH2NIy8+q1871t+GfE914dvEkidvKz8wrycxy1V17SnpNHv5PnDwr9jW1pvddi54z8GT+HLxiEJgJ4auYwPSvoezvNL8faNsk2M5Xp3Brx3xh4OuvDl4+ULQk8EdMVGW5i6j9hW0mvxNM4yhUV9Zw2tN/gc1gelG1fSiivZPnRNq+lLgelH41JDby3DhIo2cn0FDdgSb0RHgehre8L+ELvxFdIqRsIc8vXSeEfhhdaiyXN4NsPXaa9d0zSrHQbUQ2yKgA59TXg5jnUKKcKLvL8j6rJ+G6mIaqYhWj+LK3hrwvZ+HbRIoY18zHLVb1jWbXSLWSWeQKQMgZrK1jx1pulq6GQGUdBmvJNT13UNa1phc75rWc7Y1XtXxlSpKpJym7tn6LRowpQUKaskXZ/GeqXWu/wBoGNhpyttJ7Gu71bU9F8PaINSs4Y1vLpcx4HLE1lTaRaeFPBM0OrFH835kj/i5qLwH4WuNfNtqurK32K3YG1ifndg+h7Vmam58PfDMkO7xHqIP2+9U7UYf6tSevPc+3Y+9dtRRTEFFFFABRRRQAUUUUAch418EJrYGoWB8nUIfmUrxvPvWRoPisXyP4f8AESCG9xsDnivRq5Xxf4Cs/EiGeFvst8OVlXv9aBnnesfDt/D+oNei4aSJ23Bgc4FWofG174eMaWp86A43lu1TQahq/hi5/srXYnuLP7v2hhwBT9W8D2+rsl9od2LmPq0SmkM9D0DxBa69YCWCRd+PmBpyaXa6jayxXEKNk43YrxvTtJ1tdcMJlfTYE98bq9PlE2neHHumuDlBnOfvVUZOLuiJwUlaSujn9e+EVrPulsWw55xXA6p8O9b04kmLcg713/hHxzc6vdta3pNuoOEc/wAVdzJppuV/eTCRTXsYbPMRS0l7y8z53GcMYSu+aK5X5HzPcWFzbNtkiYEe1QFSOqmvpG48G6bcg74UJPfFZdx8MdMmJICr+FevT4jpP44tHgVuD68X+7mmeN+GfE134cvVnhZimfmX2r2y0vNL8f6KUbaZCvOeoNZh+Eunn/loPyrS0XwImhybrW42r6Vw5hjsNiLVKd1NdT1MoyvG4W9GraVN7o8g8YeDrrw7fMoQmJj8pFZtj4a1PUWAghJz619Aano8Ny6C8UTKe57VNb+HrS3ANsFX3FaQ4jlGmk43l3ManB8JVnKM7R7dTyjRPhJqNy6tejYhr0bQPh/peh4YIJHHqK1zFtcQm9AkPRc1zHibxevh1zC0u6Q9BXl4rNcRX0k7Lsj3MFkWEwusY3fdnY3MsdjayTfKkcSlj2Fee6v4rn1XRbnWdKO425KFfWuO13xXrd+rbJHEcnGz1FbXgDQdQMDLeQtb2D/M+eh968257NrHIp4b1vXLmO8nLeZcnIX0r0Gz03TPh/py3eslJLth+6Tr81N1nXrbRZTaaIRfzdFCjOyrHh74eXWrXX9r+KZ5ZmPMdo3G057/AOFICPRfDeoeOr5NZ8Q7kskbMNuDjzB2+g9/8j0qONIkWONVRFAVVUYAA6AChEWNFRFCqowFUYAHoKWmIKKKKACiiigAooooAKKKKACiiigCpqmlWmsWjWt5EJI2/MVwN/4H1nw5P5/hm42QDlo2PNek0UAeXW3jizu7sWGt2DpNH1m24Ga2tRtT4gsPKs7+I2uP9WG5rpNY8O6frVvJFcQIGcH94qgMDXEL8MLzQfMuNJvZJXyWCM2KBnOarpN/4bgZ7m3kmI/1JQdKg0vxr4mmgWOIvEynnd6V0c2t+M7QCPUtLSS3X+Irniki8U+EE41NGgnPUKKQDrL4pNBItpeNmbuavp8YNMWYwyxsGHU1zGtaf4T1H/TtKmYz9gaNJ8BR6tA01wY0f+HnrQGh1yfFvRi7K6ugHQk9axpPjPbyasIkgeOAd271Tn+GL34t45GijSJwSQeoq54m8AQXkluLdYUSNQGZSOaA0M3xL8Ujqd7DDpzbI1Pzc1F/wn+r3crWljL5RjGSxP3qbceDvD2lyRm5nwf4sGr8158PUijg86RJo+dyj71AzO03VfEOrX41BopsxnaeOtbnizwDdeI5LK/+1LbnguHOKcPFupyBY/DemrIijAJXrU8Xh7xX4o41hjZRHg7WwR+HWgQl5feHvCVqkd3EuoTKMDyxnmoIf+En8ZlW08ix0wnBDfLxXUeHvh3pOhMZGMl5Ke83IH4V1CqqKFUBVAwABgAUwOf8NeCNL8OZmhiEl04+eV+efb0roaKKBBRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAI8aSKVdVZT2YZFZF14P0C9cvPpds7HknbRRQBnT/AA60Zv8Aj3j+z/7ozWbcfDa4LYt9XljUdOooooC5XPwy1Qn/AJGCbH1NPj+GmoJw2uysPTJoooHcuj4ZWburT3sk+3qGTr+tacXgHw3EQx0uB2Hdhk0UUCNm1sLSxQJa20UIAx8iAcVPRRQAUUUUAFFFFABRRRQAUUUUAFFFFAH/2Q==', bku: 'data:image/png;base64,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'};
const logoPT = k => LOGO[k] ? `<i class="lg gbr"><img alt="" src="${esc(LOGO[k])}"></i>` : `<i class="lg ${k}">${USAHA[k].kode}</i>`;
try { saya = JSON.parse(localStorage.getItem('scm_user')); } catch (e) {}
/* Keluar otomatis setelah 15 menit tanpa aktivitas. Waktu terakhir dipakai bersama oleh semua tab. */
const DIAM = {batas: 15 * 6e4, ingat: 6e4, akhir: 0};
const waktuAktif = () => { try { DIAM.akhir = Math.max(DIAM.akhir, +localStorage.getItem('scm_aktif') || 0); } catch (e) {} return DIAM.akhir; };
function catatAktif(paksa) {
  const t = Date.now();
  if (paksa !== true) { if (!saya || t - waktuAktif() >= DIAM.batas) return cekDiam(); if (t - DIAM.akhir < 5000) return; }
  DIAM.akhir = t; try { localStorage.setItem('scm_aktif', t); } catch (e) {}
  if ($('#diam')) $('#diam').remove();
}
function cekDiam() {
  if (!saya) { if ($('#diam')) $('#diam').remove(); return; }
  const sisa = DIAM.batas - (Date.now() - waktuAktif()), e = $('#diam');
  if (sisa <= 0) { if (e) e.remove(); return keluar('Anda keluar otomatis karena tidak ada aktivitas selama 15 menit.'); }
  if (sisa > DIAM.ingat) { if (e) e.remove(); return; }
  const d = e || document.createElement('div');
  if (!e) { d.id = 'diam'; d.setAttribute('role', 'alert'); d.innerHTML = '<b>Masih bekerja?</b><span></span><button class="btn kecil">Tetap masuk</button>'; $('button', d).onclick = () => catatAktif(true); document.body.append(d); }
  $('span', d).textContent = 'Keluar otomatis dalam ' + Math.ceil(sisa / 1000) + ' detik';
}
['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(n => addEventListener(n, catatAktif, {passive: true, capture: true}));
document.addEventListener('visibilitychange', () => { if (!document.hidden) cekDiam(); });
setInterval(cekDiam, 1000);
const simpanMasuk = () => { try { localStorage.setItem('scm_user', JSON.stringify(saya)); } catch (e) {} };
const pad = n => ('0' + n).slice(-2);
/* Jam WIB yang sebenarnya, tidak bergantung pada zona waktu perangkat. Dibaca dengan getUTC. */
let GESER_JAM = 0;
const wib = () => new Date(Date.now() + GESER_JAM + 7 * 36e5), hariWib = () => wib().toISOString().slice(0, 10);
let HARI = hariWib();
const BLN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const num = n => Number(n).toLocaleString('id-ID', {maximumFractionDigits: 2});
const rp = n => 'Rp ' + Math.round(n).toLocaleString('id-ID');
const isUang = j => /harga|total|budget|biaya/i.test(j) && !/\b(day|km|hm|days)\b/i.test(j);
const tgl = s => s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4);
const namaBulan = m => BULAN[+m.slice(5) - 1] + ' ' + m.slice(0, 4);
const geserBulan = (m, n) => { const d = new Date(+m.slice(0, 4), +m.slice(5) - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
const selisih = t => Math.round((Date.parse(t) - Date.parse(HARI)) / 864e5);
const tampil = (v, j) => typeof v === 'number' ? (isUang(j) ? rp(v) : num(v)) : /^D:\d{4}-/.test(v) ? tgl(v.slice(2)) : /^AS-\d+-/.test(v) ? `<span class="kp">${esc(v)}</span>` : esc(v);
const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
const masihBaru = d => !!d && Date.now() - d.ts < 20 * 6e4;   // data berumur di bawah 20 menit
let D = null, page = 'dash', segar = false;
const st = {bm: 'rentang', bk: 6, dp: 3, dasar: 'max', rb: null, katAll: false, sbln: null, mode: 'service', srv: null, bar: null, patuh: null, stok: null, bud: false, bulan: HARI.slice(0, 7), kat: new Set(), pop: null, thn: 0};
/* Data tiap menu disimpan di perangkat, jadi menu langsung terbuka lalu diperbarui di belakang layar. */
const V = {}, KUNCI = ['dash', 'pemakaian', 'beli', 'po', 'harian', 'acuan', 'barang', 'daftar'];
const isiMenu = {
  dash: d => D = d, pemakaian: d => FORM.pemakaian = d, beli: d => FORM.beli = d, po: d => { po.awal = d; if (d) { PT = d.pt || {}; if (d.logo) LOGO.wln = d.logo; } }, harian: d => { KM = d; KM = denganAN(d, 'harian'); }, acuan: d => A = d, barang: d => { B = d; B = denganAN(d, 'barang'); if (d) setTimeout(lepasScan); }, daftar: d => { po.daftar = d; gambarNav(); if (d) siapkanPO(); }
};
const kunciLokal = k => 'scm10_' + usaha + '_' + k;
function pasang(k, d, v) { if (!saya) return; isiMenu[k](d); V[k] = v || ''; try { localStorage.setItem(kunciLokal(k), JSON.stringify({v: V[k], d: d})); } catch (e) {} }
function pasangLokal() { KUNCI.forEach(k => { delete V[k]; let x = null; try { x = JSON.parse(localStorage.getItem(kunciLokal(k))); } catch (e) {} if (x && x.d) { isiMenu[k](x.d); V[k] = x.v; } else isiMenu[k](null); }); }
/* Hak akun diubah admin: menu yang ditutup langsung hilang beserta datanya di perangkat. */
const MENU_DATA = {dash: ['dash'], pemakaian: ['pemakaian'], beli: ['beli'], po: ['pembelian', 'approval'], harian: ['harian', 'dash'], acuan: ['stok', 'harga'], barang: ['keluar', 'opname', 'pemakaian'], daftar: ['pembelian', 'approval']};
function buangData() { KUNCI.filter(k => !MENU_DATA[k].some(tampilMenu)).forEach(k => { isiMenu[k](null); delete V[k]; try { localStorage.removeItem(kunciLokal(k)); } catch (e) {} }); }
/* Pindah perusahaan: semua menu dan dashboard memakai data perusahaan itu. */
function gantiUsaha(k) {
  if (!saya || !saya.pt.includes(k)) return;
  kirimOp(); DN.usang.clear(); DN.tunda.clear();
  usaha = k; try { localStorage.setItem('scm_pt', k); } catch (e) {}
  Object.assign(st, {srv: null, bar: null, patuh: null, pbln: null, rb: null, stok: null, bud: false, bulan: HARI.slice(0, 7), sbln: null, pop: null}); st.kat.clear();
  Object.assign(hr, {isi: {}, periode: '', tgl: HARI, bulan: HARI.slice(0, 7), unit: null}); H.stok = H.harga = null; kosongkanBarang();
  catatAkunScan(); setTimeout(lepasScan, 300); tutupAsisten(true); bukaData(); buka(tampilMenu(page) ? page : menuAwal());
}
function bukaData() { document.documentElement.dataset.pt = usaha; terima.sudah = false; pasangLokal(); buangData(); gambarNav(); segar = true; muat(); clearTimeout(DN.t); DN.t = setTimeout(denyut, 4000); clearTimeout(siapkan.t); siapkan.t = setTimeout(siapkan, 1500); }
function hakBaru(h) {
  if (!saya || !h || String([saya.peran, saya.menu, saya.pt]) === String([h.peran, h.menu, h.pt])) return;
  saya.peran = h.peran; saya.menu = h.menu; saya.pt = h.pt; simpanMasuk();
  if (!saya.pt.includes(usaha)) return gantiUsaha(saya.pt[0]);
  buangData(); gambarNav();
  buka(tampilMenu(page) ? page : menuAwal());
}
/* Terima kiriman server: hanya berisi data yang berubah. */
function terima(r) {
  if (!saya) return;
  terima.sudah = true; if (r.saya) { ['gudang', 'scan', 'tuju', 'laju'].forEach(k => { if (r.saya[k] !== undefined && saya[k] !== r.saya[k]) { saya[k] = r.saya[k]; simpanMasuk(); catatAkunScan(); } }); gLaju(); saya.ai = r.saya.ai; if (r.saya.jabatan !== undefined && r.saya.jabatan !== saya.jabatan) { saya.jabatan = r.saya.jabatan; simpanMasuk(); if ($('#jbt')) $('#jbt').textContent = saya.jabatan; } } hakBaru(r.saya);
  const poLama = po.daftar && new Set(po.daftar.map(x => x.id));
  Object.keys(r.data).forEach(k => { lunasAN(k, (r.hit || {})[k]); pasang(k, r.data[k], r.versi[k]); DN.usang.delete(k); });
  if (r.data.daftar && poLama && boleh('approval') && tampilMenu('approval')) { const b = po.daftar.filter(x => x.status === 'MENUNGGU' && !poLama.has(x.id)); if (b.length) { bunyi(true); toast(b.length > 1 ? `${num(b.length)} Purchase Order baru menunggu approval` : `Purchase Order ${b[0].nomor} menunggu approval`); } }
  (r.lihat || []).forEach(x => po.isi[x.id] = x);
  gambarBaru(Object.keys(r.data));
}
/* Menu yang sedang terbuka digambar ulang dengan data baru. Selama ada kotak isian yang sedang dipakai, gambarnya menunggu sampai selesai. */
const sedangIsi = () => { const e = document.activeElement; return !!e && e !== document.body && $('#main').contains(e) && /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && e.type !== 'checkbox'; };
function jagaGulir(f) { const y = scrollY, l = [...document.querySelectorAll('#main .tw')].map(x => [x.scrollTop, x.scrollLeft]); f(); const b = document.querySelectorAll('#main .tw'); if (b.length === l.length) b.forEach((x, i) => { x.scrollTop = l[i][0]; x.scrollLeft = l[i][1]; }); if (scrollY !== y) scrollTo({top: y, behavior: 'instant'}); }
function gambarBaru(k) {
  const ada = x => k.includes(x);
  if (page === 'dash' && D && (ada('dash') || ada('harian')) && sedangIsi()) { k.forEach(x => DN.tunda.add(x)); return; }
  jagaGulir(() => {
    if (ada('dash') && page === 'dash') gambar(); else if (ada('harian') && page === 'dash' && D) gRen();
    if (ada('barang') && B) gambarLagi('barang');
    if (ada('harian') && KM && page === 'harian') gambarLagi('harian');
    if (ada('po') && page === 'pembelian' && $('#por')) gResumePO();
    if (ada('daftar')) { if (page === 'pembelian' && $('#pod')) gDaftarPO(); if (page === 'approval' && $('#apl') && !ap.tolak && !sedangIsi()) gApproval(); }
    if (ada('acuan') && A && hitung.ulang && (page === 'stok' || page === 'harga')) hitung.ulang();
    if ((ada('pemakaian') || ada('barang')) && page === 'pemakaian' && $('#l_BC')) $('#l_BC').innerHTML = daftarKode(FORM.pemakaian.find(x => x.id === 'BC'));
  });
}
document.addEventListener('focusout', () => setTimeout(() => { if (DN.tunda.size && !sedangIsi()) { const k = [...DN.tunda]; DN.tunda.clear(); gambarBaru(k); } }, 60));
/* ---- Data langsung ----
 * Selama web tampil di layar, denyut kecil menanyakan versi data ke server. Hanya data yang berubah dan dipakai menu yang sedang terbuka yang
 * diambil, jadi perubahan dari siapa pun muncul sendiri tanpa muat ulang. Saat server lambat atau web tidak disentuh, denyutnya jarang. */
const DN = {t: 0, w: 0, jalan: false, lagi: false, lama: 0, akun: '', usang: new Set(), tunda: new Set(), kerja: false};
const PAKAI = {dash: ['dash', 'harian'], pembelian: ['daftar', 'po'], approval: ['daftar'], beli: ['beli'], keluar: ['barang'], pemakaian: ['barang', 'pemakaian'], opname: ['barang'], harian: ['harian'], stok: ['acuan'], harga: ['acuan'], akun: []};
const IRAMA = {pembelian: 6, approval: 6, keluar: 9, pemakaian: 9, opname: 9, harian: 10, beli: 12};
const irama = () => (IRAMA[page] || 15) * 1000 * (Date.now() - DIAM.akhir > 12e4 ? 3 : 1) * Math.min(5, Math.max(1, DN.lama / 1500)) * (.85 + Math.random() * .3);
function denyutSegera(ms) { if (!saya) return; if (DN.jalan) { DN.lagi = true; return; } clearTimeout(DN.t); DN.t = setTimeout(denyut, ms || 0); }
async function denyut() {
  clearTimeout(DN.t); DN.t = 0;
  if (!saya || DN.jalan || document.hidden) return;      // layar tertutup: dilanjutkan saat dibuka lagi
  const s = saya, u = usaha, m = performance.now(); DN.jalan = true; DN.lagi = false; DN.w = Date.now();
  try {
    const h = await panggilServer('denyut', s.token, u); DN.lama = performance.now() - m;
    if (saya !== s || usaha !== u) return;
    DN.usang = new Set(Object.keys(h.v).filter(k => h.v[k] !== V[k] && MENU_DATA[k].some(tampilMenu)));
    const ambil = [...DN.usang].filter(k => PAKAI[page].includes(k) || k === 'daftar'), hak = DN.akun && h.a && DN.akun !== h.a; if (h.a) DN.akun = h.a;
    if (h.kerja && !DN.kerja) { DN.kerja = true; api('segarkan', h.kerja, V, false, PAKAI[page]).then(r => { terima(r); DN.lagi = true; }, () => {}).finally(() => { DN.kerja = false; if (DN.lagi) denyutSegera(300); }); }
    if (ambil.length || hak) terima(await api('semua', V, ambil));
  } catch (e) { DN.lama = Math.max(DN.lama, 4000); if (e.message === 'MASUK' && saya && saya.token === s.token) keluar('Silakan masuk lagi.'); }
  finally { DN.jalan = false; if (saya && !document.hidden) { clearTimeout(DN.t); DN.t = setTimeout(denyut, DN.lagi ? 400 : irama()); } }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && saya && Date.now() - DN.w > 3000) denyutSegera(150); });
/* Setelah menyimpan, versi data langsung diperiksa. Yang perlu dihitung ulang dikerjakan satu perangkat saja, atas permintaan server. */
const perbarui = () => denyutSegera(700);
function toast(t) { if (!t) return; const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 4500); }
function konfeti() {
  if (tenang) return;
  const w = ['#ffc21a', '#ff7d9c', '#4cc9f0', '#8ee04e', '#2f6bff'];
  for (let i = 0; i < 16; i++) {
    const e = document.createElement('i'); e.className = 'conf'; e.style.background = w[i % 5]; document.body.append(e);
    const x = (Math.random() - .5) * innerWidth * .8, y = -Math.random() * innerHeight * .6;
    e.animate([{transform: 'none', opacity: 1}, {transform: `translate(${x}px,${y}px) rotate(400deg)`, opacity: 1, offset: .5, easing: 'ease-in'}, {transform: `translate(${x * 1.2}px,${innerHeight * .5}px) rotate(900deg)`, opacity: 0}], {duration: 1700 + Math.random() * 700, easing: 'ease-out'}).onfinish = () => e.remove();
  }
}
/* Angka berjalan naik saat dashboard pertama tampil. */
function hitungNaik(el) {
  if (tenang) return;
  el.querySelectorAll('[data-n]').forEach(e => { const n = +e.dataset.n, f = e.dataset.rp ? rp : num, m = performance.now();
    const j = t => { const p = Math.min(1, (t - m) / 900); e.textContent = f(Math.round(n * (1 - Math.pow(1 - p, 3)))); if (p < 1 && e.isConnected) requestAnimationFrame(j); else e.textContent = f(n); };
    requestAnimationFrame(j); });
}

/* ---- Gambar ---- */
const gigi = (cx, cy, r, n, c, kls) => { let d = ''; for (let i = 0; i < n; i++) for (const [q, k] of [[0, 1], [.22, 1.2], [.5, 1.2], [.72, 1]]) { const a = (i + q) / n * 2 * Math.PI; d += (d ? 'L' : 'M') + (cx + r * k * Math.cos(a)).toFixed(1) + ' ' + (cy + r * k * Math.sin(a)).toFixed(1); }
  const l = r * .42; return `<path class="${kls}" style="transform-origin:${cx}px ${cy}px" fill="${c}" fill-rule="evenodd" d="${d}ZM${cx - l} ${cy}a${l} ${l} 0 1 0 ${2 * l} 0a${l} ${l} 0 1 0 ${-2 * l} 0"/>`; };
const roda = (x, y, r, k) => `<g class="putar cepat" style="transform-origin:${x}px ${y}px"><circle cx="${x}" cy="${y}" r="${r}" fill="#14181f"/><circle cx="${x}" cy="${y}" r="${r - 3}" fill="none" stroke="#3b424d" stroke-width="4" stroke-dasharray="6 5"/><circle cx="${x}" cy="${y}" r="${r * .45}" fill="${k}"/><path d="M${x - r * .3} ${y}h${r * .6}M${x} ${y - r * .3}v${r * .6}" stroke="#14181f" stroke-width="2.5"/></g>`;
const dus = (x, y, s, c) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="3" fill="${c}"/><path d="M${x + s * .38} ${y}h${s * .24}v${s * .34}h${-s * .24}z" fill="#14181f" opacity=".28"/>`;
const ADEGAN = {
  service: () => gigi(120, 40, 40, 12, '#f0ad00', 'putar') + gigi(196, 92, 27, 9, '#f0ad00', 'putar balik') + gigi(560, 26, 34, 11, '#f0ad00', 'putar') +
    `<path d="M-1400 190V178H0Q90 164 180 176T400 172 640 178V190Z" fill="#a86f00"/><path d="M470 178q36-46 70-22 24-30 50 0 22-8 40 22z" fill="#7a5000"/>
    <g class="maju"><circle class="asap" cx="272" cy="62" r="7" fill="#14181f"/><circle class="asap" cx="272" cy="62" r="5" fill="#14181f" style="animation-delay:1.2s"/>
    <rect x="268" y="66" width="8" height="26" rx="2" fill="#14181f"/><path d="M240 126L248 92 306 88 312 136H246Z" fill="#fff"/><path d="M252 100h38M251 108h40M250 116h42" stroke="#14181f" stroke-width="3"/>
    <path d="M302 46h46l12 52v36h-58z" fill="#14181f"/><path d="M309 53h34l9 42h-43z" fill="#9fe3ff"/><path d="M316 53l-7 20v-20z" fill="#fff" opacity=".7"/>
    <path d="M346 104h52l10 30h-62z" fill="#fff"/><path d="M356 112h30" stroke="#14181f" stroke-width="4"/>
    <g class="lengan" style="transform-origin:376px 104px"><path d="M370 96L436 112 462 138 450 148 428 128 366 112z" fill="#fff" stroke="#14181f" stroke-width="3" stroke-linejoin="round"/><path d="M392 118l44 10" stroke="#14181f" stroke-width="5"/><path d="M446 104l12 52 48 2q-34-10-46-52z" fill="#14181f"/><path d="M462 112q14 28 34 40l-10-32q-10-12-24-8z" fill="#7a5000"/><circle cx="376" cy="104" r="6" fill="#14181f"/></g>
    ${roda(276, 148, 29, '#ffc21a')}${roda(380, 148, 29, '#ffc21a')}</g>`,
  stokd: () => `<g fill="#1b4fd6"><rect x="30" y="26" width="196" height="7"/><rect x="30" y="84" width="196" height="7"/><rect x="30" y="142" width="196" height="7"/><rect x="30" y="20" width="7" height="160"/><rect x="219" y="20" width="7" height="160"/></g>` +
    dus(48, 50, 34, '#ffc21a') + dus(88, 56, 28, '#ff8a3d') + dus(140, 48, 36, '#9fe3ff') + dus(182, 58, 26, '#ffc21a') + dus(50, 108, 34, '#9fe3ff') + dus(100, 104, 38, '#ffc21a') + dus(160, 112, 30, '#ff8a3d') +
    `<rect x="-1400" y="178" width="2040" height="12" fill="#123a9e"/>
    <rect x="386" y="22" width="8" height="150" fill="#0b1c47"/><rect x="400" y="22" width="6" height="150" fill="#0b1c47"/>
    <g class="garpu"><path d="M384 100h-8v66h-76v8h86z" fill="#dfe7ff"/>${dus(306, 118, 47, '#ffc21a')}</g>
    <path d="M408 104h60l22-20h58q16 6 16 30v48H408z" fill="#ffc21a"/><path d="M424 104L436 40h74l20 44" fill="none" stroke="#0b1c47" stroke-width="7" stroke-linejoin="round"/>
    <circle cx="470" cy="66" r="11" fill="#f3c39c"/><path d="M458 64a12 12 0 0124 0h4v4h-28z" fill="#ff8a3d"/><path d="M456 104q0-24 14-26 16 2 16 26z" fill="#fff"/><path d="M500 110h48v18h-48z" fill="#0b1c47"/>${roda(438, 162, 20, '#fff')}${roda(538, 162, 20, '#fff')}`,
  budget: () => { let h = '<rect x="-1400" y="178" width="2040" height="12" fill="#075239"/>'; [[330, 3], [386, 5], [442, 4], [498, 7], [554, 6]].forEach(([x, n], a) => { for (let i = 0; i < n; i++) h += `<g class="koin" style="animation-delay:${(a * .14 + i * .1).toFixed(2)}s"><ellipse cx="${x}" cy="${172 - i * 15}" rx="25" ry="9" fill="#c98f00"/><ellipse cx="${x}" cy="${168 - i * 15}" rx="25" ry="9" fill="#ffc21a"/><ellipse cx="${x}" cy="${168 - i * 15}" rx="15" ry="5" fill="none" stroke="#c98f00" stroke-width="2"/></g>`; });
    return `<path d="M60 150L150 118 220 134 330 86 430 102 592 48" fill="none" stroke="#2aa878" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/><path d="M612 38l-34 0 18 28z" fill="#2aa878"/>` + h; },
  get beli() { return this.pembelian; }, get ren() { return this.harian; }, get keluar() { return this.pembelian; }, get opname() { return this.stok; },
  pembelian: () => `<g fill="#f07424"><rect x="60" y="66" width="60" height="112"/><rect x="130" y="40" width="46" height="138"/><rect x="560" y="54" width="60" height="124"/></g><rect x="-1400" y="172" width="2040" height="18" fill="#14181f"/>
    <g class="jalan"><path d="M-1380 181H760" stroke="#ffc21a" stroke-width="3" stroke-dasharray="32 28"/></g>
    <g class="goncang"><rect x="236" y="56" width="190" height="92" rx="5" fill="#fff"/>${dus(256, 84, 44, '#ffc21a')}${dus(306, 74, 54, '#ff7d9c')}${dus(368, 92, 36, '#4cc9f0')}<path d="M236 148h190v-20H236z" fill="#14181f"/>
    <path d="M430 76h44q10 0 16 10l22 32v34h-82z" fill="#ffc21a"/><path d="M444 86h28q6 0 10 6l14 24h-52z" fill="#9fe3ff"/><path d="M500 128h12v10h-12z" fill="#fff"/></g>${roda(282, 156, 20, '#ffc21a')}${roda(334, 156, 20, '#ffc21a')}${roda(466, 156, 20, '#ffc21a')}`,
  pemakaian: () => gigi(430, 100, 62, 14, '#14181f', 'putar') + gigi(300, 142, 38, 10, '#5dae22', 'putar balik') + gigi(556, 40, 34, 10, '#5dae22', 'putar balik') +
    `<circle cx="430" cy="100" r="15" fill="#ffc21a"/><g class="kunci" style="transform-origin:430px 100px"><path d="M430 100L560 176" stroke="#fff" stroke-width="20" stroke-linecap="round"/><path d="M404 84a30 30 0 0152 0l-14 8a13 13 0 00-24 0zM456 114a30 30 0 01-42 12l9-15a13 13 0 0018-5z" fill="#fff"/><circle cx="556" cy="174" r="5" fill="#14181f"/></g>`,
  harian: () => `<path d="M-1400 172H640V190H-1400z" fill="#14181f"/><g class="jalan"><path d="M-1380 181H760" stroke="#ffc21a" stroke-width="3" stroke-dasharray="32 28"/></g>
    <path d="M40 172L120 96 170 140 230 74 320 172z" fill="#9a78f0"/>
    <circle cx="530" cy="92" r="66" fill="#14181f"/><path d="M482 122a56 56 0 1196 0" fill="none" stroke="#fff" stroke-width="8" stroke-dasharray="3 11"/><path d="M572 56a56 56 0 016 66" fill="none" stroke="#ff7d9c" stroke-width="8"/><g class="jarum" style="transform-origin:530px 92px"><path d="M526 92L530 46 534 92z" fill="#ffc21a"/></g><circle cx="530" cy="92" r="8" fill="#ffc21a"/><rect x="504" y="118" width="52" height="19" rx="4" fill="#fff"/><text x="530" y="133" text-anchor="middle" font-weight="800" font-size="14" fill="#14181f">KM/HM</text>
    <g class="goncang"><path d="M236 84h118l-14 54H252z" fill="#ffc21a"/><path d="M246 84q18-26 46-18 26-16 50 18z" fill="#7a5000"/><path d="M264 92l8 40M292 92v40M322 92l-6 40" stroke="#14181f" stroke-width="4"/><rect x="246" y="138" width="180" height="12" fill="#14181f"/><path d="M364 80h36q10 0 14 10l14 30v26h-64z" fill="#fff"/><path d="M374 90h24q5 0 8 7l9 21h-41z" fill="#9fe3ff"/></g>${roda(278, 156, 19, '#ffc21a')}${roda(322, 156, 19, '#ffc21a')}${roda(404, 156, 19, '#ffc21a')}`,
  approval: () => gigi(120, 60, 36, 11, '#25c07f', 'putar') + `<rect x="-1400" y="178" width="2040" height="12" fill="#0b7a4b"/><rect x="250" y="26" width="150" height="160" rx="8" fill="#14181f"/><rect x="262" y="42" width="126" height="140" fill="#fff"/><rect x="298" y="16" width="54" height="22" rx="6" fill="#ffc21a"/><path d="M276 66h98M276 84h98M276 102h70M276 120h84" stroke="#b9c4cc" stroke-width="7" stroke-linecap="round"/><path d="M332 150l12 12 24-28" fill="none" stroke="#0d8a4f" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    <g class="garpu"><path d="M478 62h52v34l14 24h-80l14-24z" fill="#ff7d9c"/><circle cx="504" cy="50" r="24" fill="#ff7d9c"/><rect x="452" y="120" width="104" height="18" rx="4" fill="#14181f"/></g><path d="M446 172h116" stroke="#0b7a4b" stroke-width="8" stroke-linecap="round"/>`,
  akun: () => gigi(560, 40, 34, 11, '#f0ad00', 'putar') + '<rect x="-1400" y="178" width="2040" height="12" fill="#a86f00"/>' + [[300, '#2f6bff', 0], [400, '#14181f', 1], [500, '#0d8a4f', 2]].map(([x, c, i]) => `<g class="goncang" style="animation-duration:${1.4 + i * .3}s"><path d="M${x - 38} 180v-30q0-36 38-36t38 36v30z" fill="${c}"/><circle cx="${x}" cy="84" r="24" fill="#f3c39c"/><path d="M${x - 26} 82a26 26 0 0152 0h7v7h-66z" fill="#fff"/></g>`).join(''),
  stok: () => `<g fill="#1597c4"><rect x="190" y="30" width="400" height="7"/><rect x="190" y="96" width="400" height="7"/><rect x="190" y="164" width="400" height="7"/><rect x="190" y="18" width="7" height="172"/><rect x="388" y="18" width="7" height="172"/><rect x="583" y="18" width="7" height="172"/></g>` +
    [[210, 56, 40, '#ffc21a'], [262, 64, 32, '#fff'], [320, 52, 44, '#ff8a3d'], [410, 58, 38, '#fff'], [462, 50, 46, '#ffc21a'], [530, 62, 34, '#ff7d9c'], [212, 126, 38, '#ff7d9c'], [268, 120, 44, '#ffc21a'], [334, 130, 34, '#fff'], [412, 122, 42, '#ff8a3d'], [476, 130, 34, '#ffc21a'], [522, 120, 44, '#fff']].map(a => dus(...a)).join('') +
    `<g class="cari"><circle cx="500" cy="92" r="40" fill="#fff" opacity=".35"/><circle cx="500" cy="92" r="40" fill="none" stroke="#14181f" stroke-width="10"/><path d="M530 122l38 40" stroke="#14181f" stroke-width="16" stroke-linecap="round"/></g>`,
  harga: () => { const label = (x, c, t) => `<path d="M${x - 24} 116l24-18 24 18v46h-48z" fill="${c}"/><circle cx="${x}" cy="113" r="4" fill="#14181f"/><text x="${x}" y="148" text-anchor="middle" font-weight="800" font-size="19" fill="#14181f">${t}</text>`;
    return `<rect x="-1400" y="180" width="2040" height="10" fill="#c93f61"/><path d="M414 42h12v132h-12z" fill="#14181f"/><path d="M380 182q0-16 40-16t40 16z" fill="#14181f"/><g class="timbang" style="transform-origin:420px 44px"><rect x="298" y="39" width="244" height="10" rx="5" fill="#14181f"/>
    <g class="lawan" style="transform-origin:308px 44px"><path d="M308 44l-32 54h64z" fill="none" stroke="#14181f" stroke-width="3"/>${label(308, '#ffc21a', 'Rp')}</g><g class="lawan" style="transform-origin:532px 44px"><path d="M532 44l-32 54h64z" fill="none" stroke="#14181f" stroke-width="3"/>${label(532, '#fff', 'Rp')}</g></g><circle cx="420" cy="44" r="10" fill="#fff" stroke="#14181f" stroke-width="5"/>`; }
};
/* Halaman masuk: Wheel Loader memuat tanah ke DT. Semua gerak memakai satu putaran waktu yang sama. */
function muatTanah() {
  const rd = (x, y, q, k) => roda(x, y, q, '#ffc21a').replace('putar cepat', k);
  return `<path d="M-600 190V174H1100V190z" fill="#0a2044"/><path d="M-10 175q26-34 56-20 22-26 46 0 16-4 26 20z" fill="#7a5000"/>
  <g class="mt mt-dt"><g transform="translate(12 9.5) scale(.95)"><path class="mt mt-isi" style="transform-origin:295px 86px" d="M243 86q14-26 36-20 14-20 34-4 24-4 34 24z" fill="#8a5a08"/><path d="M236 84h118l-14 54H252z" fill="#ffc21a"/><path d="M264 92l8 40M292 92v40M322 92l-6 40" stroke="#14181f" stroke-width="4"/><rect x="246" y="138" width="180" height="12" fill="#14181f"/><path d="M364 80h36q10 0 14 10l14 30v26h-64z" fill="#fff"/><path d="M374 90h24q5 0 8 7l9 21h-41z" fill="#9fe3ff"/><rect x="420" y="126" width="9" height="8" fill="#ffc21a"/>${[278, 322, 404].map(x => rd(x, 156, 19, 'mt mt-rd')).join('')}</g></g>
  ${[[268, 0], [282, .12], [296, .05], [275, .2], [289, .26]].map(([x, t]) => `<circle class="mt mt-jt" cx="${x}" cy="54" r="5" fill="#8a5a08" style="animation-delay:${t}s"/>`).join('')}
  <g class="mt mt-wl"><g transform="translate(-204 24.5) scale(.85)"><rect x="268" y="66" width="8" height="26" rx="2" fill="#14181f"/><path d="M240 126L248 92 306 88 312 136H246Z" fill="#ffc21a"/><path d="M252 100h38M251 108h40M250 116h42" stroke="#14181f" stroke-width="3"/>
  <path d="M302 46h46l12 52v36h-58z" fill="#14181f"/><path d="M309 53h34l9 42h-43z" fill="#9fe3ff"/><path d="M316 53l-7 20v-20z" fill="#fff" opacity=".7"/><path d="M346 104h52l10 30h-62z" fill="#ffc21a"/>
  <g class="mt mt-lg" style="transform-origin:376px 104px"><g class="mt mt-bk" style="transform-origin:452px 132px"><path class="mt mt-tn" d="M458 122q14-18 28-8 14 4 18 34l-32 2z" fill="#8a5a08"/><path d="M444 104l12 54 56 0q-38-10-50-56z" fill="#eef3fb" stroke="#14181f" stroke-width="3" stroke-linejoin="round"/></g><path d="M376 104L424 112 452 132" fill="none" stroke="#14181f" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/><path d="M376 104L424 112 452 132" fill="none" stroke="#ffc21a" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><circle cx="376" cy="104" r="5" fill="#14181f"/><circle cx="452" cy="132" r="4" fill="#14181f"/></g>
  ${rd(276, 148, 29, 'mt mt-rl')}${rd(380, 148, 29, 'mt mt-rl')}</g></g>`;
}
const adegan = n => `<svg class="adegan" viewBox="0 0 640 190" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${ADEGAN[n]()}</svg>`;
const banner = (n, judul, alat, solo) => `<header class="ban b-${n} ${solo ? 'solo' : ''}"><${solo ? 'h1' : 'h2'}>${judulRapi(judul)}</${solo ? 'h1' : 'h2'}><div class="alat noprint">${alat || ''}</div>${adegan(n)}</header>`;

/* ---- Unduh Excel (.xlsx dibuat langsung di browser) ---- */
const CRC = Array.from({length: 256}, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
function zip(file) {
  const te = new TextEncoder(), isi = [], pusat = []; let pos = 0;
  const kepala = (sig, a) => { const b = new DataView(new ArrayBuffer(a.reduce((n, x) => n + x[1], 4))); b.setUint32(0, sig, true); let o = 4; a.forEach(([v, s]) => { s === 2 ? b.setUint16(o, v, true) : b.setUint32(o, v, true); o += s; }); return new Uint8Array(b.buffer); };
  file.forEach(([nama, teks]) => { const n = te.encode(nama), d = te.encode(teks); let c = ~0; for (const x of d) c = CRC[(c ^ x) & 255] ^ c >>> 8; c = ~c >>> 0;
    const umum = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x5921, 2], [c, 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]];
    const h = kepala(0x04034b50, umum); isi.push(h, n, d);
    pusat.push(kepala(0x02014b50, [[20, 2], ...umum, [0, 2], [0, 2], [0, 2], [0, 4], [pos, 4]]), n); pos += h.length + n.length + d.length; });
  const uk = pusat.reduce((a, x) => a + x.length, 0);
  return new Blob([...isi, ...pusat, kepala(0x06054b50, [[0, 2], [0, 2], [file.length, 2], [file.length, 2], [uk, 4], [pos, 4], [0, 2]])], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
/* sheet: {nama, judul, baris}; baris berupa larik nilai seperti yang dikirim server */
function excel(namaFile, sheet, utuh) {
  const X = s => esc(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ''), kol = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
  const sel = (v, a, s) => typeof v === 'number' ? `<c r="${a}" s="${s}"><v>${v}</v></c>` : /^D:\d{4}-/.test(v) ? `<c r="${a}" s="2"><v>${Date.parse(v.slice(2)) / 864e5 + 25569}</v></c>` : v === '' ? '' : `<c r="${a}" t="inlineStr"${s === 1 ? ' s="1"' : ''}><is><t xml:space="preserve">${X(v)}</t></is></c>`;
  const lembar = sheet.map(s => { const lebar = s.judul.map((j, i) => Math.min(48, [String(j), ...s.baris.map(b => String(b[i]))].reduce((a, x) => Math.max(a, x.length + 3), 10)));
    return `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${lebar.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${[s.judul, ...s.baris].map((b, r) => `<row r="${r + 1}">${b.map((v, i) => sel(v, kol(i) + (r + 1), r ? (isUang(s.judul[i]) ? 3 : 0) : 1)).join('')}</row>`).join('')}</sheetData><autoFilter ref="A1:${kol(s.judul.length - 1)}${s.baris.length + 1}"/></worksheet>`; });
  const u = 'http://schemas.openxmlformats.org/', H = '<?xml version="1.0" encoding="UTF-8"?>', rel = u + 'officeDocument/2006/relationships';
  const blob = zip([['[Content_Types].xml', `${H}<Types xmlns="${u}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheet.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${H}<Relationships xmlns="${u}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${H}<workbook xmlns="${u}spreadsheetml/2006/main" xmlns:r="${rel}"><sheets>${sheet.map((s, i) => `<sheet name="${X(s.nama.slice(0, 31))}" sheetId="${i + 1}"${s.sembunyi ? ' state="hidden"' : ''} r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="${u}package/2006/relationships">${sheet.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheet.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${H}<styleSheet xmlns="${u}spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFC21A"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf xfId="0" numFmtId="14" applyNumberFormat="1"/><xf xfId="0" numFmtId="3" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...lembar.map((x, i) => [`xl/worksheets/sheet${i + 1}.xml`, x])]);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = utuh ? namaFile + '.xlsx' : `${namaFile} ${HARI}.xlsx`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const S = b => b.map(x => x.s);
const EXCEL = {
  service: () => { const s = {...D.service, service: D.service.service.filter(diBulan), non: D.service.non.filter(diBulan)}, p = (n, b) => [{nama: n + ' lewat batas', judul: s.judul, baris: S(b.filter(x => x.t < HARI))}, {nama: n + ' belum lewat', judul: s.judul, baris: S(b.filter(x => x.t >= HARI))}];
    return [...p('Service', s.service), ...p('Non Service', s.non), {nama: 'Kepatuhan ' + namaBulan(D.kepatuhan.bulan), judul: D.kepatuhan.judul, baris: S(D.kepatuhan.baris)}, {nama: 'Kepatuhan per bulan', judul: ['BULAN', 'HARUS DISERVICE', 'REALISASI', 'BELUM REALISASI', 'KEPATUHAN (%)'], baris: bulanPatuh().map(m => { const b = m === D.kepatuhan.bulan ? D.kepatuhan.baris : D.kepatuhan.riwayat[m], k = b.filter(x => x.ok).length; return [namaBulan(m), b.length, k, b.length - k, persenPatuh(b)]; })}, {nama: 'Riwayat kepatuhan', judul: ['BULAN', ...D.kepatuhan.judul], baris: bulanPatuh().slice(1).flatMap(m => D.kepatuhan.riwayat[m].map(x => [namaBulan(m), ...x.s]))}]; },
  stok: () => { const R = resumeStok(); return [{nama: 'Resume', judul: ['BAGIAN', 'JUMLAH ITEM', 'TOTAL BELI'], baris: [['Minimum stock: minus', R.minus.length, ''], ['Minimum stock: tepat 0', R.nol.length, ''], ['Minimum stock: di atas 0', R.plus.length, ''], ['DEADSTOCK', R.dead.length, R.nilai], ...R.umur.map(x => ['DEADSTOCK ' + x[0].toLowerCase(), x[1], x[2]]), ...R.kat.map(x => ['DEADSTOCK ' + x.k, x.j, x.n])]}, ...lembarStok()]; },
  budget: () => { if (st.bm !== 'rentang') return lembarBudget(); const R = rentang(), h = R.lalu.length || 1, B = [...R.lalu, R.kini, ...R.depan].map(x => x.m), pil = D.budget.baris.filter(cocokKat);
    return [{nama: 'Estimasi pengajuan', judul: ['BULAN', 'BUDGET JADWAL PENGGANTIAN', 'BUDGET RATA-RATA HISTORICAL', 'BUDGET ESTIMASI PENGAJUAN'], baris: [...R.depan, {m: '', n: R.depan.reduce((a, x) => a + x.n, 0), est: R.est}].map(x => [x.m ? namaBulan(x.m) : 'TOTAL', x.n, Math.round(x.m ? R.rata : R.rata * R.depan.length), Math.round(x.est)])},
      {nama: 'Per bulan', judul: ['BULAN', 'JENIS', 'JUMLAH ITEM', 'TOTAL'], baris: [...R.lalu.map(x => [namaBulan(x.m), 'Pembelanjaan', x.j, x.n]), [namaBulan(R.kini.m), 'Budget bulan ini', R.kini.j, R.kini.n], ...R.depan.map(x => [namaBulan(x.m), 'Jadwal penggantian', x.j, x.n])]},
      lembarBanding([...R.lalu, R.kini].map(x => x.m)),
      {nama: 'Per kategori', judul: [D.budget.judulKategori, 'TOTAL PEMBELANJAAN', 'TOTAL RATA-RATA PER BULAN', 'TOTAL JADWAL PENGGANTIAN'], baris: R.kat.map(x => [x.k, x.lalu, Math.round(x.lalu / h), x.depan])},
      {nama: 'Rincian pembelanjaan', judul: [D.budget.judulKategori, ...D.budget.judulBelanja], baris: pil.filter(x => x.t.slice(0, 7) < R.kini.m && B.includes(x.t.slice(0, 7))).map(x => [x.k, ...x.s])},
      {nama: 'Realisasi ' + namaBulan(R.kini.m), judul: [D.budget.judulKategori, ...D.budget.judulBelanja], baris: beliBln(R.kini.m).map(x => [x.k, ...x.s])},
      {nama: 'Rincian budget', judul: ['TANGGAL', D.budget.judulKategori, ...D.budget.judul], baris: pil.filter(x => x.t.slice(0, 7) >= R.kini.m && B.includes(x.t.slice(0, 7))).map(x => ['D:' + x.t.slice(0, 10), x.k, ...x.s])}]; }
};
const lembarStok = () => Object.values(kelompokStok()).map(k => ({nama: k[0].replace(':', ''), judul: k[1], baris: S(k[2])}));
const lembarBudget = () => [{nama: (bulanLalu() ? 'Pembelanjaan ' : 'Budget ') + namaBulan(st.bulan), judul: [D.budget.judulKategori, ...judulBudget()], baris: barisBudget().map(x => [x.k, ...x.s])}, ...(st.bulan <= D.budget.kini ? [lembarBanding([st.bulan])] : []), ...(st.bulan === D.budget.kini ? [{nama: 'Realisasi ' + namaBulan(st.bulan), judul: [D.budget.judulKategori, ...D.budget.judulBelanja], baris: beliBln(st.bulan).map(x => [x.k, ...x.s])}] : [])];

/* Animasi berhenti saat tidak terlihat, supaya perangkat tetap ringan. */
const layar = {observe() {}};      // gambar menu dibuat diam supaya web ringan
document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('sembunyi', document.hidden));

/* ---- Navigasi ---- */
const tampilMenu = id => id === 'akun' ? boleh('admin') : !!saya && (saya.menu || []).includes(id) && USAHA[usaha].menu.includes(id);
const menuAwal = () => (MENU.find(x => tampilMenu(x[0])) || ['dash'])[0];
/* Nama menu dan judul halaman ditulis dengan huruf besar di awal kata; judul kolom tabel tetap persis seperti di sheet. */
const judulRapi = s => s.split(' ').map(w => /^(KM\/HM|KM|HM|PO|WLN|BKU|PT)$/.test(w) ? w : w.slice(0, 1) + w.slice(1).toLowerCase()).join(' ');
function gambarNav() {
  const n = $('#nav'), tunggu = (po.daftar || []).filter(x => x.status === 'MENUNGGU').length, U = USAHA[usaha];
  if (!saya) { n.innerHTML = ''; return; }
  const banyak = (saya.pt || []).length > 1;
  n.innerHTML = `<button id="lipat" aria-label="Buka atau tutup menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button><button class="pt" id="ptb" ${banyak ? 'aria-haspopup="true" aria-expanded="false"' : 'disabled'}>${logoPT(usaha)}<span><b>${U.nama}</b></span>${banyak ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 9.5l4-4 4 4M8 14.5l4 4 4-4"/></svg>' : ''}</button><div class="daftarmenu"></div><div class="akunku"><i>${esc(saya.nama.trim().slice(0, 1).toUpperCase())}</i><span>${esc(saya.nama)}</span><a href="#" id="klr">Keluar</a></div>`;
  const w = $('.daftarmenu', n);
  const urutan = KELOMPOK.flatMap(([judul, isi]) => isi.filter(tampilMenu).map((id, i) => [...MENU.find(x => x[0] === id), i ? '' : judul]));
  urutan.forEach(([id, nama, d, judul]) => { if (judul) { const h = document.createElement('h6'); h.textContent = judul; w.append(h); } const b = document.createElement('button'); b.className = 'm-' + id; b.innerHTML = `<i class="ik"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg></i><b>${judulRapi(nama)}</b>${id === 'approval' && tunggu ? `<em class="jml">${tunggu}</em>` : ''}`; b.dataset.id = id; b.title = judulRapi(nama); b.setAttribute('aria-label', judulRapi(nama)); b.classList.toggle('on', id === page); b.onclick = () => { n.classList.remove('buka'); buka(id); }; w.append(b); });
  $('#lipat').onclick = () => n.classList.toggle('buka');
  $('#klr').onclick = e => { e.preventDefault(); keluar(''); };
  if (banyak) $('#ptb').onclick = e => { e.stopPropagation(); if ($('#ptp')) return tutupPT();
    const q = $('#ptb').getBoundingClientRect(), p = document.createElement('div'); p.id = 'ptp'; p.style.left = q.left + 'px'; p.style.top = q.bottom + 8 + 'px'; p.style.width = Math.max(q.width, 260) + 'px';
    p.innerHTML = saya.pt.map(k => `<button data-pt="${k}" class="${k === usaha ? 'on' : ''}">${logoPT(k)}<span>${USAHA[k].nama}</span></button>`).join('');
    document.body.append(p); $('#ptb').setAttribute('aria-expanded', 'true');
    p.querySelectorAll('[data-pt]').forEach(b => b.onclick = () => { tutupPT(); if (b.dataset.pt !== usaha) gantiUsaha(b.dataset.pt); }); $('button', p).focus(); };
}
function tutupPT() { const p = $('#ptp'); if (p) p.remove(); if ($('#ptb')) $('#ptb').setAttribute('aria-expanded', 'false'); }
document.addEventListener('click', e => { if (!e.target.closest('#ptp')) tutupPT(); if (!e.target.closest('nav,#ptp')) $('#nav').classList.remove('buka'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') tutupPT(); });
function buka(id) {
  if (id !== 'akun') ak.pin = null;
  const pindah = page !== id || buka.dulu !== id; buka.dulu = id;
  page = id; document.body.className = 'p-' + id; st.pop = null; $('#tip').style.display = 'none';
  document.querySelectorAll('nav [data-id]').forEach(b => { b.classList.toggle('on', b.dataset.id === id); }); gLaju();
  if (id === 'dash') dash(); else if (id === 'harian') harian(); else if (id === 'keluar') halamanKeluar(); else if (id === 'opname') halamanOpname(); else if (id === 'pembelian') halamanPO(); else if (id === 'approval') halamanApproval(); else if (id === 'akun') halamanAkun(); else if (id === 'pemakaian' || id === 'beli') formulir(id); else hitung(id);
  if (pindah) keAtas();
  if (saya && (PAKAI[id].some(k => DN.usang.has(k)) || Date.now() - DN.w > 4000)) denyutSegera(PAKAI[id].some(k => DN.usang.has(k)) ? 0 : 350);
}
/* Menu baru selalu tampil dari atas, termasuk bila isinya menyusul. */
const keAtas = () => scrollTo({top: 0, left: 0, behavior: 'instant'});
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
document.addEventListener('click', e => { if (st.pop && !e.target.closest('.pop')) tutupPop(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && st.pop) tutupPop(); });
function tutupPop() { const s = st.pop === 'sbulan'; st.pop = null; if (page === 'dash') s ? gService() : gBudget(); }

/* ---- Tabel rincian ---- */
function tabel(el, jud, baris, opsi) {
  const ang = jud.map((_, i) => baris.some(b => typeof b.s[i] === 'number') && baris.every(b => b.s[i] === '' || typeof b.s[i] === 'number'));
  el.innerHTML = `<div class="tools"><span><b>${esc(opsi.nama)}</b> · ${num(baris.length)} item</span><input type="search" placeholder="Cari" aria-label="Cari"></div><div class="tw"><table><thead><tr>${jud.map((j, i) => `<th class="${ang[i] ? 'n' : ''}">${esc(j)}</th>`).join('')}${opsi.sisa ? '<th>Sisa hari</th>' : ''}</tr></thead><tbody></tbody></table></div>`;
  const status = v => v === 'Sudah' ? '<span class="tag g">✓ Sudah</span>' : `<span class="tag r">${esc(v)}</span>`;
  const isi = q => {
    const b = q ? baris.filter(x => x.s.some((v, i) => String(tampil(v, jud[i])).toLowerCase().includes(q))) : baris;
    $('tbody', el).innerHTML = b.map(x => { const d = opsi.sisa ? selisih(x.t) : 0;
      return `<tr class="${opsi.sisa && d < 0 ? 'late' : ''}">${x.s.map((v, i) => opsi.sel && opsi.sel(x, i, v) || `<td class="${ang[i] ? 'n' : ''}">${jud[i] === 'REALISASI' ? status(v) : tampil(v, jud[i])}</td>`).join('')}${opsi.sisa ? `<td><span class="tag ${d < 0 ? 'r' : ''}">${d < 0 ? 'Lewat ' + -d + ' hari' : d === 0 ? 'Hari ini' : d + ' hari lagi'}</span></td>` : ''}</tr>`; }).join('')
      || `<tr><td class="empty" colspan="99">Tidak ada data</td></tr>`;
  };
  isi(''); $('input', el).oninput = e => isi(e.target.value.trim().toLowerCase());
}

/* ---- Dashboard ---- */
/* Data yang sudah ikut terkirim bersama jawaban login. */
let AWAL = null;
const ptLalu = () => { try { return localStorage.getItem('scm_pt') || ''; } catch (e) { return ''; } };
async function muat(paksa) {
  const awal = AWAL; AWAL = null;
  try { terima(!paksa && awal && awal.u === usaha ? awal.d : await (paksa ? api('segarkan', ['dash', 'acuan'], V) : api('semua', V))); if (!saya) return; segar = true;
    if (!paksa && tampilMenu('dash') && !masihBaru(D)) terima(await api('segarkan', ['dash', 'acuan'], V, true)); }
  catch (e) { segar = false; if (page === 'dash' && !D) $('#main').innerHTML = `<section class="card utuh"><p class="err">${esc(e.message)}</p><button class="btn" id="cbl">Coba lagi</button></section>`, $('#cbl').onclick = () => buka('dash'); else toast(e.message); }
}
function dash() {
  if (D) gambar(true); else $('#main').innerHTML = sapa('<small id="tunggu" role="status">Memuat data…</small>') + [['service', 'SERVICE'], ['stokd', 'STOK'], ['budget', 'BUDGETING'], ['ren', 'RENCANA KERJA UNIT']].map(x => banner(...x) + '<section class="card"><div class="sk"></div></section>').join('');
  if (!D) { const m = Date.now(), j = setInterval(() => { const e = $('#tunggu'); if (!e) return clearInterval(j); e.textContent = `Memuat data… ${Math.round((Date.now() - m) / 1000)} detik`; }, 1000); }
  if (!segar) { segar = true; muat(); }
}
/* Sapaan di atas dashboard. */
const tglJam = () => { const d = wib(); return `${['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][d.getUTCDay()]}, ${d.getUTCDate()} ${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()} · ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} WIB`; };
function sapa(kanan) {
  const j = wib().getUTCHours(), s = j < 11 ? 'pagi' : j < 15 ? 'siang' : j < 18 ? 'sore' : 'malam';
  return `<header class="hero"><div><small id="jam">${tglJam()}</small><h1>Selamat ${s}, ${esc(saya.nama.trim().split(/\s+/)[0])}</h1><p>Semangat kerjanya, ya!</p></div><div class="hkanan"><small>${USAHA[usaha].nama}</small><b>${esc(saya.nama)}</b><span id="jbt">${esc(saya.jabatan || '')}</span>${kanan ? `<div>${kanan}</div>` : ''}</div></header>`;
}
/* Jam berjalan. Saat berganti hari, semua hitungan "hari ini" ikut berganti. */
setInterval(() => {
  if ($('#jam')) $('#jam').textContent = tglJam();
  const h = hariWib(); if (h === HARI) return;
  const lama = HARI; HARI = h;
  if (hr.tgl === lama && !Object.keys(hr.isi).length) hr.tgl = h;
  if (st.bulan === lama.slice(0, 7)) st.bulan = h.slice(0, 7);
  if (hr.bulan === lama.slice(0, 7)) hr.bulan = h.slice(0, 7);
  if (Object.keys(op.isi).length) { kirimOp(); op.isi = {}; op.akhir = ''; simpanDraf(); if (page === 'opname') gOpname(); }      // stock opname dihitung per hari
  if (saya) { if (page === 'dash' && D) gambar(); muat(true); }
}, 1000);
function gambar(hidup) {
  const xl = id => `<button class="btn kecil" data-xl="${id}">Unduh Excel</button>`;
  $('#main').innerHTML = `${sapa('')}
  ${banner('service', 'SERVICE', xl('service'))}<section class="card" id="srv"></section>${banner('stokd', 'STOK', xl('stok'))}<section class="card" id="stk"></section>${banner('budget', 'BUDGETING', xl('budget'))}<section class="card" id="bud"></section>${banner('ren', 'RENCANA KERJA UNIT', '<button class="btn kecil" id="hxl">Unduh Excel</button>')}<section class="card" id="ren"></section>`;
  const nf = {service: 'Service', stok: 'Stok', budget: 'Budgeting'};
  document.querySelectorAll('[data-xl]').forEach(b => b.onclick = () => excel(nf[b.dataset.xl], EXCEL[b.dataset.xl]()));
  gService(hidup); gStok(); gBudget(); gRen(hidup);
  document.querySelectorAll('.ban').forEach(b => layar.observe(b));
  if (hidup) hitungNaik($('#main'));
}
const kpi = (id, n, v, on, dot, uang) => `<button class="kpi ${on ? 'on' : ''}" data-k="${id}" aria-expanded="${!!on}"><span>${dot ? `<i class="dot ${dot}"></i>` : ''}${esc(n)}</span><strong data-n="${v}" ${uang ? 'data-rp="1"' : ''}>${uang ? rp(v) : num(v)}</strong></button>`;

const diBulan = x => !st.sbln || x.t.slice(0, 7) === st.sbln;
/* Pemilih bulan dan tahun untuk SERVICE; kosong berarti semua bulan. */
function pilihBulanService() {
  const v = st.sbln, kini = HARI.slice(0, 7);
  return `<div class="geser"><button data-sg="-1" aria-label="Bulan sebelumnya">‹</button><div class="pop"><button data-sp aria-expanded="${st.pop === 'sbulan'}">${v ? namaBulan(v) : 'Semua bulan'} ▾</button>${st.pop === 'sbulan' ? `<div class="panel"><div class="thn"><button data-st="-1" aria-label="Tahun sebelumnya">‹</button><b>${st.thn}</b><button data-st="1" aria-label="Tahun berikutnya">›</button></div><div class="bln">${BLN.map((x, i) => { const m = st.thn + '-' + pad(i + 1); return `<button data-sb="${m}" class="${m === v ? 'on' : ''} ${m === kini ? 'kini' : ''}">${x}</button>`; }).join('')}</div><button class="btn alt kecil" data-sb="" style="width:100%;margin-top:10px">Semua bulan</button></div>` : ''}</div><button data-sg="1" aria-label="Bulan berikutnya">›</button></div>`;
}
function pasangBulanService(el) {
  const ubah = m => { st.sbln = m; st.srv = null; st.pop = null; gService(true); };
  el.querySelectorAll('[data-sg]').forEach(x => x.onclick = () => ubah(st.sbln ? geserBulan(st.sbln, +x.dataset.sg) : HARI.slice(0, 7)));
  $('[data-sp]', el).onclick = e => { e.stopPropagation(); st.pop = st.pop === 'sbulan' ? null : 'sbulan'; st.thn = +(st.sbln || HARI).slice(0, 4); gService(); };
  el.querySelectorAll('[data-st]').forEach(x => x.onclick = e => { e.stopPropagation(); st.thn += +x.dataset.st; gService(); });
  el.querySelectorAll('[data-sb]').forEach(x => x.onclick = e => { e.stopPropagation(); ubah(x.dataset.sb || null); });
}
/* Kepatuhan bulan yang dipilih; kosong = bulan berjalan. */
const bulanPatuh = () => [D.kepatuhan.bulan, ...Object.keys(D.kepatuhan.riwayat || {}).sort().reverse()];
const patuhBulan = () => { const K = D.kepatuhan, m = st.pbln && (K.riwayat || {})[st.pbln] ? st.pbln : K.bulan; return m === K.bulan ? K : {bulan: m, judul: K.judul, baris: K.riwayat[m], lalu: 1}; };
const persenPatuh = b => b.length ? Math.round(b.filter(x => x.ok).length / b.length * 1000) / 10 : 0;
function gService(hidup) {
  const el = $('#srv'), b = D.service[st.mode].filter(diBulan), lewat = b.filter(x => x.t < HARI), belum = b.filter(x => x.t >= HARI), P = patuhBulan();
  const ok = P.baris.filter(x => x.ok), nok = P.baris.filter(x => !x.ok), ps = P.baris.length ? Math.round(ok.length / P.baris.length * 1000) / 10 : 0, kel = 2 * Math.PI * 62;
  el.innerHTML = `<div class="baris"><div class="seg" role="group"><button data-m="service">Service</button><button data-m="non">Non Service</button></div>${pilihBulanService()}</div>
  <div class="kpis">${kpi('lewat', 'Sudah melewati batas', lewat.length, st.srv === 'lewat', 'r')}${kpi('belum', 'Belum melewati batas', belum.length, st.srv === 'belum', 'b')}</div>
  <div class="legend"><span><i class="dot r"></i>Sudah lewat</span><span><i class="dot"></i>Akan datang</span></div><div class="chart ${hidup ? 'hidup' : ''}"></div><div class="detail" id="dsrv" hidden></div>
  <div class="patuh"><div class="ring" role="img" aria-label="Kepatuhan ${num(ps)} persen"><svg viewBox="0 0 150 150"><circle cx="75" cy="75" r="62" fill="none" stroke="#eceff3" stroke-width="16"/>${ps ? `<circle class="isi" cx="75" cy="75" r="62" fill="none" stroke="#0d8a4f" stroke-width="16" stroke-linecap="round" stroke-dasharray="${kel}" stroke-dashoffset="${hidup ? kel : kel * (1 - ps / 100)}"/>` : ''}</svg><b>${num(ps)}%</b></div>
  <div><div class="baris"><h3>Kepatuhan Service</h3><div class="geser"><button data-pg="1" aria-label="Kepatuhan bulan sebelumnya" ${bulanPatuh().indexOf(P.bulan) >= bulanPatuh().length - 1 ? 'disabled' : ''}>‹</button><select id="pbl" aria-label="Bulan kepatuhan">${bulanPatuh().map(m => `<option value="${m}" ${m === P.bulan ? 'selected' : ''}>${namaBulan(m)} · ${num(persenPatuh(m === D.kepatuhan.bulan ? D.kepatuhan.baris : D.kepatuhan.riwayat[m]))}%</option>`).join('')}</select><button data-pg="-1" aria-label="Kepatuhan bulan berikutnya" ${bulanPatuh().indexOf(P.bulan) <= 0 ? 'disabled' : ''}>›</button></div></div><div class="kpis">${kpi('jadwal', 'Harus diservice', P.baris.length, st.patuh === 'jadwal')}${kpi('ok', 'Realisasi', ok.length, st.patuh === 'ok')}${kpi('nok', 'Belum realisasi', nok.length, st.patuh === 'nok', 'r')}</div></div></div><div class="detail" id="dpat" hidden></div>`;
  if (hidup && ps) requestAnimationFrame(() => requestAnimationFrame(() => { const c = $('.isi', el); if (c) c.style.strokeDashoffset = kel * (1 - ps / 100); }));
  el.querySelectorAll('[data-m]').forEach(x => { x.classList.toggle('on', x.dataset.m === st.mode); x.onclick = () => { st.mode = x.dataset.m; st.srv = null; gService(true); hitungNaik(el.querySelector('.kpis')); }; });
  el.querySelectorAll('.kpi').forEach(k => k.onclick = () => { const i = k.dataset.k; if (i === 'lewat' || i === 'belum') st.srv = st.srv === i ? null : i; else st.patuh = st.patuh === i ? null : i; gService(); });
  pasangBulanService(el);
  const ubahPatuh = m => { st.pbln = m; gService(); }; $('#pbl').onchange = e => ubahPatuh(e.target.value); el.querySelectorAll('[data-pg]').forEach(x => x.onclick = () => ubahPatuh(bulanPatuh()[bulanPatuh().indexOf(P.bulan) + +x.dataset.pg]));
  grafik($('.chart', el), b);
  if (st.srv) { const d = $('#dsrv'); d.hidden = false; const m = {lewat: ['Sudah melewati batas', lewat], belum: ['Belum melewati batas', belum], bar: st.bar}[st.srv]; tabel(d, D.service.judul, m[1], {nama: m[0], sisa: true}); }
  if (st.patuh) { const d = $('#dpat'); d.hidden = false; const m = {jadwal: ['Harus diservice', P.baris], ok: ['Realisasi', ok], nok: ['Belum realisasi', nok]}[st.patuh]; const nk = st.patuh === 'nok' && !P.lalu, tanpa = a => nk ? a.slice(0, -2) : a; tabel(d, tanpa(P.judul), m[1].map(x => ({...x, s: tanpa(x.s)})), {nama: m[0], sisa: nk}); }
}
/* Jumlah item per bulan target; bulan berjalan dipisah menjadi sudah lewat dan akan datang. */
function grafik(el, b) {
  if (!b.length) { el.innerHTML = '<div class="empty">Tidak ada data</div>'; return; }
  const kini = HARI.slice(0, 7), geser = n => { const d = new Date(+HARI.slice(0, 4), +HARI.slice(5, 7) - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
  const bln = b.map(x => x.t.slice(0, 7)).filter(m => m >= geser(-5) && m <= geser(9)).sort();
  let a = 0, z = 1; while (bln[0] < geser(a)) a--; while (bln[bln.length - 1] > geser(z)) z++;
  const dari = geser(a), sampai = geser(z), g = [];
  const tambah = (n, f, r, l) => { const x = b.filter(f); g.push({n: n, b: x, r: r, l: l || n.replace(' (lewat)', '')}); };
  if (st.sbln) { for (let i = 1, n = new Date(+st.sbln.slice(0, 4), +st.sbln.slice(5), 0).getDate(); i <= n; i++) { const t = st.sbln + '-' + pad(i); tambah(i + ' ' + namaBulan(st.sbln), x => x.t === t, t < HARI, String(i)); } } else {
  if (b.some(x => x.t.slice(0, 7) < dari)) tambah('Sebelumnya', x => x.t.slice(0, 7) < dari, true);
  for (let i = a; i <= z; i++) { const m = geser(i), nm = BLN[+m.slice(5) - 1] + ' ' + m.slice(2, 4);
    if (m === kini) { tambah(nm + ' (lewat)', x => x.t.slice(0, 7) === m && x.t < HARI, true); tambah(nm, x => x.t.slice(0, 7) === m && x.t >= HARI, false); }
    else tambah(nm, x => x.t.slice(0, 7) === m, i < 0); }
  if (b.some(x => x.t.slice(0, 7) > sampai)) tambah('Setelahnya', x => x.t.slice(0, 7) > sampai, false); }
  const W = 1000, H = 220, base = 184, w = W / g.length, mx = Math.max(...g.map(x => x.b.length), 1), bw = Math.min(44, w * .6);
  const ix = g.findIndex(x => !x.r);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Jumlah item per bulan target penggantian">
  <line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="#c2c2c2"/>${!st.sbln || st.sbln === kini ? `<line x1="${ix * w}" x2="${ix * w}" y1="14" y2="${base}" stroke="#666" stroke-dasharray="4 4"/><text x="${Math.min(ix * w + 6, W - 60)}" y="20">Hari ini</text>` : ''}` +
  g.map((x, i) => { const h = x.b.length ? Math.max(4, x.b.length / mx * 130) : 0, cx = i * w + w / 2, r = Math.min(4, h);
    return `<g class="bar" style="--i:${i}" data-i="${i}" ${x.b.length ? 'tabindex="0" role="button"' : ''} aria-label="${x.n}: ${x.b.length} item"><rect x="${i * w}" y="26" width="${w}" height="${H - 26}" fill="transparent"/>${h ? `<path fill="${x.r ? '#d92d20' : '#0071e3'}" d="M${cx - bw / 2},${base}v${-(h - r)}q0,${-r} ${r},${-r}h${bw - 2 * r}q${r},0 ${r},${r}v${h - r}z"/><text class="v" x="${cx}" y="${base - h - 7}" text-anchor="middle">${x.b.length}</text>` : ''}<text x="${cx}" y="${base + 18}" text-anchor="middle">${x.l}</text></g>`; }).join('') + '</svg>';
  const tip = $('#tip');
  el.querySelectorAll('.bar').forEach(e => { const x = g[+e.dataset.i];
    e.onmousemove = v => { tip.style.display = 'block'; tip.textContent = `${x.n}: ${x.b.length} item`; tip.style.left = Math.min(v.clientX + 12, innerWidth - 170) + 'px'; tip.style.top = v.clientY + 12 + 'px'; };
    e.onmouseleave = () => tip.style.display = 'none';
    const pilih = () => { if (!x.b.length) return; tip.style.display = 'none'; st.srv = 'bar'; st.bar = [x.n, x.b]; gService(); };
    e.onclick = pilih; e.onkeydown = v => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); pilih(); } }; });
}


const kelompokStok = () => { const s = D.stok; return {dead: ['DEADSTOCK', s.judulDead, s.dead], minus: ['Minimum stock: minus', s.judulMin, s.min.filter(x => x.n < 0)],
  plus: ['Minimum stock: di atas 0', s.judulMin, s.min.filter(x => x.n > 0)], nol: ['Minimum stock: tepat 0', s.judulMin, s.min.filter(x => x.n === 0)]}; };
const beliDead = x => { const i = D.stok.judulDead.length - 1; return typeof x.s[i] === 'number' ? x.s[i] : 0; };
/* Resume STOK: angka penting, daftar yang perlu dibeli, dan isi deadstock. */
function resumeStok() {
  const s = D.stok, dead = s.dead, min = s.min, minus = min.filter(x => x.n < 0).sort((a, z) => a.n - z.n), nol = min.filter(x => !x.n), plus = min.filter(x => x.n > 0), kat = {};
  dead.forEach(x => { const k = kat[x.k || 'TANPA KATEGORI'] = kat[x.k || 'TANPA KATEGORI'] || {k: x.k || 'TANPA KATEGORI', j: 0, n: 0}; k.j++; k.n += beliDead(x); });
  const batas = n => 'D:' + geserBulan(HARI.slice(0, 7), -n) + HARI.slice(7), umur = [['Kurang dari 6 bulan', 0, 0], ['6 sampai 12 bulan', 0, 0], ['Lebih dari 12 bulan', 0, 0]];
  dead.forEach(x => { const t = String(x.s[2]); if (!/^D:/.test(t)) return; const u = umur[t > batas(6) ? 0 : t > batas(12) ? 1 : 2]; u[1]++; u[2] += beliDead(x); });
  return {minus: minus, nol: nol, plus: plus, semua: min.length, dead: dead, nilai: dead.reduce((a, x) => a + beliDead(x), 0), umur: umur, kat: Object.values(kat).sort((a, z) => z.n - a.n || z.j - a.j)};
}
const satuanStok = x => String(x.s[6] || '').toUpperCase();
function htmlResumeStok() {
  const R = resumeStok(), p = n => num(Math.round(n / R.semua * 1000) / 10) + '%', mk = Math.max(...R.kat.map(x => x.n), 1), kal = [];
  if (!R.semua && !R.dead.length) return '<p class="empty">Belum ada data stok</p>';
  if (R.minus.length) kal.push(`<b>${num(R.minus.length)} dari ${num(R.semua)} item</b> stoknya di bawah minimum dan perlu dibeli.`, `Yang paling kurang: <b>${esc(R.minus[0].s[3])}</b>, kurang ${num(-R.minus[0].n)} ${esc(satuanStok(R.minus[0]))}.`);
  else if (R.semua) kal.push('Tidak ada item yang stoknya di bawah minimum.');
  if (R.nol.length) kal.push(`<b>${num(R.nol.length)} item</b> tepat di batas minimum.`);
  if (R.dead.length) kal.push(`DEADSTOCK <b>${num(R.dead.length)} item</b> dengan total beli <b>${rp(R.nilai)}</b>, terbesar di kategori <b>${esc(R.kat[0].k)}</b>.`);
  const bagian = [['r', 'Kurang', R.minus.length], ['y', 'Tepat minimum', R.nol.length], ['b', 'Di atas minimum', R.plus.length]];
  return `<div class="resume"><h3>Resume Stok</h3><ul>${kal.map(x => `<li>${x}</li>`).join('')}</ul></div><div class="duak">
  ${R.semua ? `<div class="kotak"><h4>Minimum stock</h4><div class="susun" role="img" aria-label="${bagian.map(x => x[1] + ' ' + x[2]).join(', ')}">${bagian.filter(x => x[2]).map(x => `<i class="${x[0]}" style="flex:${x[2]}">${num(x[2])}</i>`).join('')}</div><div class="legend">${bagian.map(x => `<span><i class="dot ${x[0]}"></i>${x[1]} ${p(x[2])}</span>`).join('')}</div>
  ${R.minus.length ? `<h4>Paling perlu dibeli</h4><ol class="urut">${R.minus.slice(0, 7).map(x => `<li><span><b>${esc(x.s[3])}</b><small>${esc(x.s[4] || '-')}</small></span><em>${num(x.n)} ${esc(satuanStok(x))}</em></li>`).join('')}</ol>` : ''}</div>` : ''}
  ${R.dead.length ? `<div class="kotak"><h4>DEADSTOCK per kategori</h4><div class="btg">${R.kat.slice(0, 7).map(x => `<div><span><b>${esc(x.k)}</b><small>${num(x.j)} item</small></span><span class="trk"><i style="width:${Math.max(x.n ? 1 : 0, x.n / mk * 100).toFixed(1)}%"></i></span><em>${rp(x.n)}</em></div>`).join('')}</div>${R.kat.length > 7 ? `<small class="lain">${num(R.kat.length - 7)} kategori lain: ${rp(R.kat.slice(7).reduce((a, x) => a + x.n, 0))}</small>` : ''}
  <h4>Umur DEADSTOCK</h4><div class="umur">${R.umur.map(x => `<div><small>${x[0]}</small><b>${num(x[1])} item</b><small>${rp(x[2])}</small></div>`).join('')}</div></div>` : ''}</div>`;
}
function gStok() {
  const el = $('#stk'), P = kelompokStok(), dot = {minus: 'r', plus: 'b', nol: 'y'};
  el.innerHTML = `<div class="kpis">${Object.keys(P).filter(k => k !== 'nol' || P.nol[2].length).map(k => kpi(k, P[k][0], P[k][2].length, st.stok === k, dot[k])).join('')}</div><div class="detail" hidden></div>${htmlResumeStok()}`;
  el.querySelectorAll('.kpi').forEach(k => k.onclick = () => { st.stok = st.stok === k.dataset.k ? null : k.dataset.k; gStok(); });
  if (P[st.stok]) { const d = $('.detail', el); d.hidden = false; tabel(d, P[st.stok][1], P[st.stok][2], {nama: P[st.stok][0]}); }
}
/* ---- BUDGETING beberapa bulan: rata-rata ke belakang dan estimasi ke depan ---- */
const DASAR = {max: 'Yang tertinggi', rata: 'Rata-rata historical', jadwal: 'Jadwal penggantian'};
const cocokKat = x => !st.kat.size || st.kat.has(x.k);
const pendek = n => n >= 1e9 ? num(Math.round(n / 1e8) / 10) + ' M' : n >= 1e6 ? num(Math.round(n / 1e5) / 10) + ' jt' : n >= 1e3 ? num(Math.round(n / 1e3)) + ' rb' : num(Math.round(n));
function rentang() {
  const kini = D.budget.kini, per = {}, semua = D.budget.baris.map(x => x.t.slice(0, 7)).filter(m => m < kini).sort(), awal = semua[0] || kini, kat = {};
  D.budget.baris.filter(cocokKat).forEach(x => { const m = x.t.slice(0, 7), p = per[m] = per[m] || {n: 0, j: 0}; p.n += x.n; p.j++; });
  const bln = m => ({m: m, n: (per[m] || {n: 0}).n, j: (per[m] || {j: 0}).j}), lalu = [], depan = [];
  for (let i = st.bk; i; i--) { const m = geserBulan(kini, -i); if (m >= awal) lalu.push(bln(m)); }
  const total = lalu.reduce((a, x) => a + x.n, 0), rata = lalu.length ? total / lalu.length : 0;
  for (let i = 1; i <= st.dp; i++) { const x = bln(geserBulan(kini, i)); depan.push({...x, est: st.dasar === 'rata' ? rata : st.dasar === 'jadwal' ? x.n : Math.max(rata, x.n)}); }
  const a = lalu.length ? lalu[0].m : '', z = depan[depan.length - 1].m;
  D.budget.baris.filter(cocokKat).forEach(x => { const m = x.t.slice(0, 7), l = a && m >= a && m < kini, d = m > kini && m <= z; if (!l && !d) return; const k = kat[x.k] = kat[x.k] || {k: x.k, lalu: 0, depan: 0}; k[l ? 'lalu' : 'depan'] += x.n; });
  return {kini: bln(kini), lalu: lalu, depan: depan, total: total, rata: rata, est: depan.reduce((q, x) => q + x.est, 0), kat: Object.values(kat).sort((q, w) => w.lalu - q.lalu || w.depan - q.depan)};
}
const pilihAngka = (id, judul, isi, v) => `<label class="f">${judul}<select data-rg="${id}">${isi.map(([k, n]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
const kontrolRentang = () => `<div class="dua">${pilihAngka('bk', 'Ke belakang', [1, 2, 3, 6, 9, 12, 18, 24].map(n => [n, n + ' bulan']), st.bk)}${pilihAngka('dp', 'Ke depan', [1, 2, 3, 4, 6, 9, 12].map(n => [n, n + ' bulan']), st.dp)}${pilihAngka('dasar', 'Dasar estimasi', Object.entries(DASAR), st.dasar)}</div>`;
function htmlRentang(R) {
  const h = R.lalu.length, d = R.depan, kosong = !R.total && !R.kini.n && !d.some(x => x.n), mk = Math.max(...R.kat.map(x => x.lalu), 1), K = st.katAll ? R.kat : R.kat.slice(0, 8), tj = d.reduce((a, x) => a + x.n, 0);
  const kartu = (n, v, k, kls) => `<div class="kpi ${kls || ''}"><span>${n}</span><strong>${rp(v)}</strong><small>${k}</small></div>`, dari = R.lalu.length ? namaBulan(R.lalu[0].m) + ' - ' + namaBulan(R.lalu[h - 1].m) : 'Belum ada data';
  if (kosong) return '<p class="empty">Belum ada data budgeting</p>';
  return `<div class="kpis angka">${kartu('Rata-rata per bulan', R.rata, h ? h + ' bulan terakhir' : 'Belum ada data')}${kartu('Total pembelanjaan', R.total, dari)}${kartu('Budget ' + namaBulan(R.kini.m), R.kini.n, num(R.kini.j) + ' item')}${kartu('Realisasi ' + namaBulan(R.kini.m), jumlahKan(beliBln(R.kini.m), x => x.n), num(beliBln(R.kini.m).length) + ' pembelian')}${kartu('Estimasi pengajuan', R.est, d.length + ' bulan ke depan', 'utama')}</div>
  <div class="legend"><span><i class="dot"></i>Pembelanjaan</span><span><i class="dot n"></i>Budget bulan ini</span><span><i class="dot e"></i>Estimasi pengajuan</span><span><i class="dot j"></i>Jadwal penggantian</span>${h ? `<span><i class="grsh"></i>Rata-rata ${rp(R.rata)}</span>` : ''}</div>
  <div class="chart" id="brg"></div><div class="detail" id="bdt" hidden></div>
  ${htmlBanding([R.kini, ...[...R.lalu].reverse()].map(x => x.m))}
  <div class="duak lebar"><div class="kotak"><h4>Estimasi pengajuan budget</h4><div class="tw"><table><thead><tr><th>BULAN</th><th class="n">JADWAL PENGGANTIAN</th><th class="n">RATA-RATA HISTORICAL</th><th class="n">ESTIMASI PENGAJUAN</th></tr></thead><tbody>${d.map(x => `<tr><td>${BLN[+x.m.slice(5) - 1]} ${x.m.slice(0, 4)}</td><td class="n">${rp(x.n)}</td><td class="n">${rp(R.rata)}</td><td class="n"><b>${rp(x.est)}</b></td></tr>`).join('')}</tbody><tfoot><tr><td><b>Total</b></td><td class="n">${rp(tj)}</td><td class="n">${rp(R.rata * d.length)}</td><td class="n"><b>${rp(R.est)}</b></td></tr></tfoot></table></div></div>
  <div class="kotak"><h4>Rata-rata per bulan menurut kategori</h4>${h && R.total ? `<div class="btg">${K.map(x => `<div><span><b>${esc(x.k)}</b><small>${num(Math.round(x.lalu / R.total * 1000) / 10)}%</small></span><span class="trk"><i style="width:${Math.max(x.lalu ? 1 : 0, x.lalu / mk * 100).toFixed(1)}%"></i></span><em>${rp(x.lalu / h)}</em></div>`).join('')}</div>${R.kat.length > 8 ? `<button class="btn alt kecil" id="kal">${st.katAll ? 'Tampilkan 8 teratas' : 'Tampilkan ' + R.kat.length + ' kategori'}</button>` : ''}` : '<p class="empty">Belum ada data</p>'}</div></div>`;
}
function pasangRentang(el, R) {
  el.querySelectorAll('[data-rg]').forEach(x => x.onchange = () => { const k = x.dataset.rg; st[k] = k === 'dasar' ? x.value : +x.value; st.rb = null; gBudget(); });
  if ($('#kal')) $('#kal').onclick = () => { st.katAll = !st.katAll; gBudget(); };
  const g = $('#brg'); if (!g) return;
  const B = [...R.lalu.map(x => ({...x, c: '#0071e3', v: x.n, t: 'Pembelanjaan'})), {...R.kini, c: '#14306b', v: R.kini.n, t: 'Budget'}, ...R.depan.map(x => ({...x, v: x.est, e: 1, t: 'Estimasi'}))];
  const L = Math.max(62, 1040 / B.length), W = L * B.length, dasar = 184, mx = Math.max(R.rata, ...B.map(x => Math.max(x.v, x.n)), 1), y = n => n / mx * 146, bw = Math.min(56, L * .66);
  const kotak = (x, n, warna, gaya) => { const t = n ? Math.max(3, y(n)) : 0, k = Math.min(4, t); return t ? `<path ${gaya || ''} fill="${warna}" d="M${x} ${dasar}v${-(t - k)}q0-${k} ${k}-${k}h${bw - 2 * k}q${k} 0 ${k} ${k}v${t - k}z"/>` : ''; };
  g.innerHTML = `<svg viewBox="0 0 ${W} 214" style="min-width:${Math.min(W, B.length * 50)}px" role="img" aria-label="Pembelanjaan, budget, dan estimasi per bulan"><path d="M0 ${dasar}.5H${W}" stroke="#b9bfc7"/>${B.map((x, i) => { const px = i * L + (L - bw) / 2, cx = i * L + L / 2;
    return `<g class="bar" data-i="${i}" style="--i:${i / 2}" tabindex="0" role="button" aria-label="${namaBulan(x.m)}: ${x.t} ${rp(x.v)}"><rect x="${i * L}" y="0" width="${L}" height="214" fill="${st.rb === x.m ? '#eef3fc' : 'transparent'}"/>${x.e ? kotak(px, x.v, '#d5e3fb', 'stroke="#0071e3" stroke-width="1.5" stroke-dasharray="5 3"') + kotak(px, x.n, '#7aaef7') : kotak(px, x.v, x.c)}<text x="${cx}" y="204" text-anchor="middle">${BLN[+x.m.slice(5) - 1]} ${x.m.slice(2, 4)}</text></g>`; }).join('')}${R.lalu.length ? `<path d="M0 ${(dasar - y(R.rata)).toFixed(1)}H${W}" stroke="#c2410c" stroke-width="2" stroke-dasharray="7 5" pointer-events="none"/>` : ''}${B.map((x, i) => { const a = Math.max(x.v, x.e ? x.n : 0); return `<text class="v tb" x="${i * L + L / 2}" y="${dasar - (a ? Math.max(3, y(a)) : 0) - 8}" text-anchor="middle">${pendek(x.v)}</text>`; }).join('')}</svg>`;
  const kunci = [usaha, st.bk, st.dp, st.dasar, [...st.kat]].join(); g.classList.toggle('hidup', st.rgl !== kunci);
  if (st.rgl !== kunci) g.scrollLeft = (R.lalu.length + 1) / B.length * g.scrollWidth - g.clientWidth * .7;
  st.rgl = kunci;
  const tip = $('#tip');
  g.querySelectorAll('.bar').forEach(e => { const x = B[+e.dataset.i];
    e.onmousemove = v => { tip.style.display = 'block'; tip.textContent = `${namaBulan(x.m)}: ${x.t} ${rp(x.v)}${x.e ? ', jadwal ' + rp(x.n) : ''}`; tip.style.left = Math.max(8, Math.min(v.clientX + 12, innerWidth - 330)) + 'px'; tip.style.top = v.clientY + 14 + 'px'; };
    e.onmouseleave = () => tip.style.display = 'none';
    const pilih = () => { tip.style.display = 'none'; st.rb = st.rb === x.m ? null : x.m; const gl = g.scrollLeft; gBudget(); if ($('#brg')) $('#brg').scrollLeft = gl; };
    e.onclick = pilih; e.onkeydown = v => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); pilih(); } }; });
  if (st.rb) { const d = $('#bdt'); d.hidden = false; tabel(d, st.rb < R.kini.m ? D.budget.judulBelanja : D.budget.judul, D.budget.baris.filter(x => cocokKat(x) && x.t.slice(0, 7) === st.rb), {nama: namaBulan(st.rb)}); }
}
/* Rencana budget dan realisasi pembelian per bulan. Rencana bulan lalu dibaca dari catatan awal bulan. */
const jumlahKan = (b, f) => b.reduce((a, x) => a + f(x), 0);
function rencanaBln(m) {
  const c = (D.budget.rencana || {})[m];
  if (c) return Object.keys(c).filter(k => cocokKat({k: k})).reduce((a, k) => a + c[k][0], 0);
  return m < D.budget.kini ? null : jumlahKan(D.budget.baris.filter(x => cocokKat(x) && x.t.slice(0, 7) === m), x => x.n);
}
const beliBln = m => (m === D.budget.kini ? D.budget.beli || [] : m < D.budget.kini ? D.budget.baris : []).filter(x => cocokKat(x) && x.t.slice(0, 7) === m);
const banding = m => { const r = rencanaBln(m), a = jumlahKan(beliBln(m), x => x.n); return {m: m, r: r, a: a, s: r === null ? null : r - a, p: r ? Math.round(a / r * 1000) / 10 : null}; };
const JB = ['BULAN', 'RENCANA BUDGET', 'REALISASI PEMBELIAN', 'SELISIH', 'REALISASI %'];
const lembarBanding = l => ({nama: 'Rencana dan realisasi', judul: ['BULAN', 'BUDGET RENCANA', 'TOTAL REALISASI PEMBELIAN', 'TOTAL SELISIH', 'REALISASI %'], baris: l.map(banding).map(x => [namaBulan(x.m), x.r === null ? 'Belum tercatat' : Math.round(x.r), x.a, x.s === null ? '' : Math.round(x.s), x.p === null ? '' : x.p])});
const htmlBanding = l => `<div class="kotak" style="margin-top:16px"><h4>Rencana budget dan realisasi</h4><div class="tw"><table><thead><tr>${JB.map((j, i) => `<th class="${i ? 'n' : ''}">${j}</th>`).join('')}<th></th></tr></thead><tbody>${l.map(banding).map(x => `<tr><td>${namaBulan(x.m)}</td><td class="n">${x.r === null ? '<span class="tag">Belum tercatat</span>' : rp(x.r)}</td><td class="n">${rp(x.a)}</td><td class="n">${x.s === null ? '-' : `<b class="${x.s < 0 ? 'lbhn' : ''}">${rp(x.s)}</b>`}</td><td class="n">${x.p === null ? '-' : num(x.p) + '%'}</td><td>${x.p === null ? '' : `<div class="pasang2 ${x.p > 100 ? 'lbh' : ''}"><i style="width:${Math.min(100, x.p)}%"></i></div>`}</td></tr>`).join('')}</tbody></table></div></div>`;
const bulanLalu = () => st.bulan < D.budget.kini;
const judulBudget = () => bulanLalu() ? D.budget.judulBelanja : D.budget.judul;
const barisBudget = () => D.budget.baris.filter(x => x.t.slice(0, 7) === st.bulan && (!st.kat.size || st.kat.has(x.k)));
function gBudget() {
  const el = $('#bud'); if (!el) return;
  const rg = st.bm === 'rentang', R = rg ? rentang() : null;
  const b = barisBudget(), nm = namaBulan(st.bulan), kini = HARI.slice(0, 7), n = st.kat.size;
  const kat = [...new Set(D.budget.baris.map(x => x.k))].sort();
  const lama = $('.kat', el), gulir = lama ? lama.scrollTop : 0, cari = $('#ck') ? $('#ck').value : '';
  const pBulan = st.pop === 'bulan' ? `<div class="panel"><div class="thn"><button data-th="-1" aria-label="Tahun sebelumnya">‹</button><b>${st.thn}</b><button data-th="1" aria-label="Tahun berikutnya">›</button></div><div class="bln">${BLN.map((x, i) => { const m = st.thn + '-' + pad(i + 1); return `<button data-bl="${m}" class="${m === st.bulan ? 'on' : ''} ${m === kini ? 'kini' : ''}">${x}</button>`; }).join('')}</div></div>` : '';
  const pKat = st.pop === 'kat' ? `<div class="panel"><input id="ck" type="search" placeholder="Cari kategori" aria-label="Cari kategori" value="${esc(cari)}"><div class="kat">${kat.map(k => `<label><input type="checkbox" value="${esc(k)}" ${st.kat.has(k) ? 'checked' : ''}>${esc(k)}</label>`).join('')}</div><button class="btn alt kecil" id="ksem" style="width:100%">Tampilkan semua</button></div>` : '';
  el.innerHTML = `<div class="baris"><div class="seg" role="group"><button data-bm="rentang" class="${rg ? 'on' : ''}">Beberapa Bulan</button><button data-bm="bulan" class="${rg ? '' : 'on'}">Per Bulan</button></div></div><div class="baris">${rg ? kontrolRentang() : `<div class="geser kiri"><button data-g="-1" aria-label="Bulan sebelumnya">‹</button><div class="pop"><button data-p="bulan" aria-expanded="${st.pop === 'bulan'}">${nm} ▾</button>${pBulan}</div><button data-g="1" aria-label="Bulan berikutnya">›</button>${st.bulan !== kini ? '<button class="btn alt kecil" id="kini" style="width:auto;height:41px;padding:0 14px">Bulan ini</button>' : ''}</div>`}
  <div class="pop"><button data-p="kat" class="${n ? 'isi' : ''}" aria-expanded="${st.pop === 'kat'}">${n === 0 ? 'Semua kategori' : n === 1 ? esc([...st.kat][0]) : n + ' kategori'} ▾</button>${pKat}</div></div>
  ${rg ? htmlRentang(R) : `<div class="kpis">${kpi('t', (bulanLalu() ? 'Total pembelanjaan ' : 'Total budget ') + nm, b.reduce((a, x) => a + x.n, 0), st.bud === true, '', true)}${kpi('j', 'Jumlah item', b.length, st.bud === true)}${st.bulan === D.budget.kini ? kpi('b', 'Realisasi pembelian', jumlahKan(beliBln(st.bulan), x => x.n), st.bud === 'beli', '', true) : ''}</div><div class="detail" hidden></div>${st.bulan <= D.budget.kini ? htmlBanding([st.bulan]) : ''}`}`;
  el.querySelectorAll('[data-bm]').forEach(x => x.onclick = () => { st.bm = x.dataset.bm; st.pop = null; gBudget(); });
  if (rg) pasangRentang(el, R);
  const ubah = f => () => { f(); gBudget(); };
  el.querySelectorAll('[data-g]').forEach(x => x.onclick = ubah(() => st.bulan = geserBulan(st.bulan, +x.dataset.g)));
  el.querySelectorAll('[data-p]').forEach(x => x.onclick = e => { e.stopPropagation(); st.pop = st.pop === x.dataset.p ? null : x.dataset.p; st.thn = +st.bulan.slice(0, 4); gBudget(); if ($('#ck')) $('#ck').focus(); });
  el.querySelectorAll('[data-th]').forEach(x => x.onclick = e => { e.stopPropagation(); st.thn += +x.dataset.th; gBudget(); });
  el.querySelectorAll('[data-bl]').forEach(x => x.onclick = e => { e.stopPropagation(); st.bulan = x.dataset.bl; st.pop = null; gBudget(); });
  if ($('#kini')) $('#kini').onclick = ubah(() => st.bulan = kini);
  if (pKat) {
    const saring = () => { const q = $('#ck').value.trim().toUpperCase(); el.querySelectorAll('.kat label').forEach(l => l.style.display = l.textContent.toUpperCase().includes(q) ? '' : 'none'); };
    saring(); $('.kat', el).scrollTop = gulir; $('#ck').oninput = saring;
    $('.kat', el).onclick = e => e.stopPropagation();
    $('.kat', el).onchange = e => { e.target.checked ? st.kat.add(e.target.value) : st.kat.delete(e.target.value); gBudget(); };
    $('#ksem').onclick = e => { e.stopPropagation(); st.kat.clear(); st.pop = null; gBudget(); };
  }
  if (!rg) el.querySelectorAll('.kpi').forEach(k => k.onclick = ubah(() => { const v = k.dataset.k === 'b' ? 'beli' : true; st.bud = st.bud === v ? false : v; }));
  if (!rg && st.bud) { const d = $('.detail', el); d.hidden = false; const beli = st.bud === 'beli' && st.bulan === D.budget.kini; tabel(d, beli ? D.budget.judulBelanja : judulBudget(), beli ? beliBln(st.bulan) : b, {nama: (beli ? 'Realisasi pembelian ' : '') + nm}); }
}

/* ---- Angka gaya Indonesia: titik ribuan, koma desimal ---- */
const keAngka = s => { s = String(s || '').replace(/\./g, '').replace(',', '.'); return s === '' || s === '-' || isNaN(s) ? null : Number(s); };
function rapiAngka(i) {
  const v = i.value.replace(/[^\d,\-]/g, '').replace(/(?!^)-/g, ''), [u, ...d] = v.split(',');
  i.value = u.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d.length ? ',' + d.join('') : '');
}
document.addEventListener('input', e => { if (e.target.dataset && 'angka' in e.target.dataset) rapiAngka(e.target); }, true);
const T = s => String(s || '').trim().toUpperCase();
const pil = p => p.map(x => `<option value="${esc(x.trim())}">${esc(x.trim())}</option>`).join('');

/* ---- Formulir ---- */
const FORM = {}, FORMULIR = {pemakaian: 'pemakaian', beli: 'pembelian'};
const tombolXl = '<button class="btn kecil" id="uxl">Unduh Excel</button>';
const kerangka = (id, alat) => { $('#main').innerHTML = banner(id, MENU.find(x => x[0] === id)[1], alat, true) + '<section class="card utuh"><div class="sk"></div></section>'; layar.observe($('.ban')); };
/* ---- Isi PEMAKAIAN dari foto: hasil bacaan mengisi formulir, pengguna memeriksa lalu menekan Finish ---- */
let foto = null;      // {gambar, baris, i, saya, pt}
const htmlFoto = () => `<div class="foto noprint"><label class="btn alt tbh"><span>Isi dari foto</span><input type="file" accept="image/*,application/pdf" multiple aria-label="Pilih foto pemakaian"></label><div class="fhs" role="status"></div></div>`;
async function bacaFoto(file) {
  if (!file.length || foto && foto.sibuk) return;
  const f = foto = {baris: [], i: 0, sibuk: true, tulis: 'Membaca foto…'}; gFoto();
  try {
    let hal = [];
    await muatBarang();
    for (const x of file) {                            // foto label barcode tidak perlu dikirim ke server
      if (/^image\//.test(x.type)) { const q = (await cariQR(x).catch(() => [])).map(k => itemB(POLA_QR.exec(k)[1])).filter(Boolean); if (q.length) { const g = await gambarKecil(x); [...new Set(q)].forEach(y => f.baris.push({isi: {BC: y[0]}, nama: y[1], part: y[2], saran: [], gambar: g})); continue; } }
      hal = hal.concat(await bacaLampiran(x));
    }
    if (foto !== f) return;
    if (hal.length > 5) throw new Error('Maksimal 5 foto catatan sekali baca');
    for (let n = 0; n < hal.length; n++) {
      f.tulis = hal.length > 1 ? `Membaca foto ${n + 1} dari ${hal.length}…` : 'Membaca foto…'; if (foto === f) gFoto();
      const r = await api('bacaFoto', hal[n]); if (foto !== f) return;
      r.baris.forEach(b => f.baris.push({...b, gambar: hal[n]}));
    }
    if (!f.baris.length) throw new Error('Tidak ada isi pemakaian yang terbaca. Coba foto lebih dekat dan terang.');
    f.sibuk = false; f.tulis = ''; isiFoto();
  } catch (e) { if (foto === f) { foto = {baris: [], i: 0, tulis: e.message, salah: true}; gFoto(); } }
}
function isiFoto() {
  const fm = $('.card form'); if (!fm || page !== 'pemakaian' || !foto || !foto.baris[foto.i]) return;
  const x = foto.baris[foto.i]; fm.reset(); $('.err', fm).textContent = '';
  FORM.pemakaian.forEach(d => { const i = fm.elements[d.id], v = x.isi[d.id]; i.classList.remove('bad', 'terbaca');
    if (v === undefined) return;
    i.value = d.tipe === 'number' ? String(v).replace('.', ',') : v; if (d.tipe === 'number') rapiAngka(i);
    i.classList.toggle('terbaca', !!i.value); });
  pk.pilih = null; gPilihKeluar(fm, true); gFoto();
}
function gFoto() {
  const el = $('.fhs'); if (!el || page !== 'pemakaian') return;
  $('.foto label').hidden = !!(foto && foto.sibuk);
  const x = foto && foto.baris[foto.i];
  if (!foto) { el.innerHTML = ''; return; }
  if (foto.sibuk || !x) { el.innerHTML = `<p class="${foto.salah ? 'err' : ''}">${esc(foto.tulis)}</p>`; return; }
  const kosong = FORM.pemakaian.filter(d => x.isi[d.id] === undefined).map(d => d.judul), n = foto.baris.length;
  el.innerHTML = `<div class="fdua"><a href="#" id="fbs" aria-label="Perbesar foto"><img alt="Foto pemakaian" src="${esc(x.gambar)}"></a><div><b>${n > 1 ? `Item ${foto.i + 1} dari ${n}. ` : ''}Periksa isiannya sebelum Finish</b>${x.nama || x.part ? `<p>${esc([x.nama, x.part].filter(Boolean).join(' · '))}</p>` : ''}${kosong.length ? `<p>Belum terbaca: ${esc(kosong.join(', '))}</p>` : ''}
  ${x.saran.length ? `<p>KODE PAKAI yang mungkin cocok:</p><div class="cth">${x.saran.map(s => `<button type="button" data-kp="${esc(s[0])}"><b>${esc(s[0])}</b> ${esc(s[1])}</button>`).join('')}</div>` : ''}
  <div class="atas2" style="margin-top:12px">${n > 1 && foto.i < n - 1 ? '<button type="button" class="btn alt kecil" id="flw">Lewati item ini</button>' : ''}<button type="button" class="btn alt kecil" id="fht">Hapus foto</button></div></div></div>`;
  $('#fbs').onclick = e => { e.preventDefault(); $('.fdua').classList.toggle('besar'); };
  el.querySelectorAll('[data-kp]').forEach(b => b.onclick = () => { const i = $('.card form').elements.BC; if (!i) return; i.value = b.dataset.kp; i.classList.remove('bad'); i.classList.add('terbaca'); pk.pilih = null; gPilihKeluar($('.card form'), true); });
  if ($('#flw')) $('#flw').onclick = () => { foto.i++; isiFoto(); };
  $('#fht').onclick = () => { foto = null; const f = $('.card form'); f.reset(); f.querySelectorAll('.terbaca').forEach(i => i.classList.remove('terbaca')); pk.pilih = null; gPilihKeluar(f); gFoto(); };
}
/* Setelah Finish, item berikutnya dari foto yang sama langsung terisi. */
function fotoBerikut() {
  document.querySelectorAll('.terbaca').forEach(i => i.classList.remove('terbaca'));
  if (!foto || foto.sibuk || !foto.baris.length) return;
  if (++foto.i < foto.baris.length) isiFoto(); else { foto = null; gFoto(); }
}

/* Kode yang sudah ada di BARANG KELUAR ditaruh paling atas. */
const daftarKode = d => { const l = [...new Set((B ? B.keluar : []).filter(x => x[3] > 0).map(x => x[1]).reverse())], ada = new Set(l.map(T)); return l.map(k => `<option value="${esc(k)}">${esc((itemB(k) || [])[1] || '')} | BARANG KELUAR</option>`).join('') + (!boleh('admin') ? [] : d.pilihan || []).filter(k => !ada.has(T(k))).map(k => `<option value="${esc(k)}">${esc((itemB(k) || [])[1] || '')}</option>`).join(''); };
async function formulir(id) {
  kerangka(id);
  try { await Promise.all([FORM[id] || api('getForm', FORMULIR[id]).then(x => pasang(id, x)), id !== 'pemakaian' || B || muatBarang()]); } catch (e) { if (page === id) $('.card').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  if (page !== id) return;
  const pakai = id === 'pemakaian', f = pakai ? [...FORM[id]].sort((a, z) => (z.id === 'BC') - (a.id === 'BC')) : FORM[id];
  const kolom = d => pakai && d.id === 'BC' ? `<label class="f kpu">${esc(d.judul)}<input name="BC" list="l_BC" placeholder="Ketik lalu pilih"><datalist id="l_BC">${daftarKode(d)}</datalist></label>` : `<label class="f">${esc(d.judul)}${
    d.pilihan && d.pilihan.length <= 40 ? `<select name="${d.id}">${d.pilihan.length === 1 ? '' : '<option value="">Pilih</option>'}${pil(d.pilihan)}</select>` :
    d.pilihan ? `<input name="${d.id}" list="l_${d.id}" placeholder="Ketik lalu pilih"><datalist id="l_${d.id}">${pil(d.pilihan)}</datalist>` :
    d.tipe === 'number' ? `<input name="${d.id}" inputmode="decimal" data-angka>` : `<input name="${d.id}" type="${d.tipe}">`}${pakai && d.id === 'AY' ? '<small class="oto" id="ayo" hidden>Otomatis dari BARANG KELUAR</small>' : ''}</label>`, sisa = `<div class="grid">${f.filter(d => !pakai || d.id !== 'BC').map(kolom).join('')}</div>`;
  $('.card').innerHTML = `${pakai ? htmlFoto().replace('<label', tombolKamera.replace('Scan kamera', 'Scan barcode') + ' <label') : ''}<form novalidate autocomplete="off">${pakai ? `${kolom(f[0])}<div id="pkl"></div><fieldset id="pks" disabled>${sisa}</fieldset>` : sisa}<p class="err" role="alert"></p><button class="btn">Finish</button></form>`;
  const fm = $('.card form');
  if (pakai) { pk.pilih = null; fm.addEventListener('input', e => { if (e.target.name === 'BC') { pk.pilih = null; gPilihKeluar(fm, true); } }); $('.foto input').onchange = e => { const l = [...e.target.files]; e.target.value = ''; bacaFoto(l); }; gFoto(); isiFoto(); }
  const sah = d => { const v = fm.elements[d.id].value.trim();
    return v && (!d.pilihan || d.pilihan.some(x => T(x) === T(v)) || pakai && d.id === 'BC' && !!itemB(v)) && (d.tipe !== 'number' || keAngka(v) !== null); };
  fm.oninput = e => e.target.classList.remove('bad', 'terbaca');
  if (pakai && SC.isi) { isiKodePakai(SC.isi); SC.isi = ''; }
  if (isiUlang && isiUlang.id === id) { const d = isiUlang.d; isiUlang = null; if (pakai) isiKodePakai(d.BC); f.forEach(k => { const i = fm.elements[k.id]; if (i) i.value = typeof d[k.id] === 'number' ? num(d[k.id]) : d[k.id]; }); }
  fm.onsubmit = async e => {
    e.preventDefault();
    const data = {}, salah = [];
    f.forEach(d => { const i = fm.elements[d.id], ok = sah(d); data[d.id] = d.tipe === 'number' ? keAngka(i.value) : i.value.trim(); i.classList.toggle('bad', !ok); if (!ok) salah.push(d.judul); });
    if (salah.length) { $('.err', fm).textContent = 'Lengkapi dulu: ' + salah.join(', '); $('.bad', fm).focus(); return; }
    if (pakai) { const l = keluarKode(data.BC), x = l.find(y => y[0] === pk.pilih), er = !l.length && !boleh('admin') ? 'Kode pakai ini belum ada di BARANG KELUAR' : l.length && !x ? 'Pilih dulu barang keluarnya' : x && data.BG > x[3] ? `QTY melebihi barang keluar yang dipilih (${num(x[3])})` : ''; if (er) { $('.err', fm).textContent = er; if (x) fm.elements.BG.classList.add('bad'); return; } }
    const pilih = pk.pilih, nama = pakai ? (itemB(data.BC) || [data.BC, data.BC])[1] : data.V;
    antrikan('simpanForm', [FORMULIR[id], data, ...(pakai && pilih ? [pilih] : [])], (pakai ? 'Pemakaian: ' : 'Pembelian: ') + nama);
    fm.reset(); $('.err', fm).textContent = ''; if (pakai) { pk.pilih = null; $('#l_BC').innerHTML = daftarKode(f[0]); gPilihKeluar(fm); fotoBerikut(); }
    konfeti(); toast(nama + ' tercatat'); scrollTo({top: 0, behavior: 'instant'});
  };
}

/* ---- PERBANDINGAN STOK dan PERBANDINGAN HARGA (rumus LAMPIRAN PENGAJUAN) ---- */
let A = null;
const H = {stok: null, harga: null}, baru = () => ({c: '', d: '', f: '', g: ''});
/* Baris PURCHASE yang cocok; nama atau part number yang kosong tidak ikut menyaring. */
const cocok = r => T(r.c) || T(r.d) ? A.baris.filter(x => (!T(r.c) || T(x[0]) === T(r.c)) && (!T(r.d) || T(x[1]) === T(r.d))) : [];
const HITUNG = {
  stok: r => { const b = cocok(r), g = keAngka(r.g) || 0, e = Math.round(b.reduce((a, x) => a + x[4], 0) * 1e6) / 1e6;
    if (!b.length) return {salah: T(r.c) || T(r.d)};
    const m = A.min[T(r.c || b[0][0])];
    return {e: e, f: m === undefined ? '' : m, h: m === undefined ? '' : Math.round((e - m + g) * 1e6) / 1e6}; },
  harga: r => { const b = cocok(r);
    if (!b.length) return {salah: T(r.c) || T(r.d)};
    const e = b.reduce((a, x) => x[2] > a[2] ? x : a)[3], f = keAngka(r.f), g = keAngka(r.g);
    return {e: e, h: e === '' || f === null || g === null ? '' : e * g - f * g}; }
};
/* Nama file lampiran: item paling atas dan tanggal dibuat. */
const namaBersih = t => t.replace(/[\/\\:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim();
const namaItem = r => r.c.trim() || (cocok(r)[0] || [])[0] || r.d.trim();
function namaLampiran(id) {
  const r = H[id].find(x => T(x.c) || T(x.d));
  return namaBersih(`Lampiran Perbandingan ${id === 'stok' ? 'Stock' : 'Harga'} (${r ? namaItem(r) + ' ' : ''}${tgl(HARI).replace(/\//g, '-')})`);
}
function cetak(nama, kelas) { const j = document.title; document.title = nama; if (kelas) document.body.classList.add(kelas); print(); if (kelas) document.body.classList.remove(kelas); setTimeout(() => document.title = j, 1000); }
async function hitung(id) {
  kerangka(id);
  try { if (!A) pasang('acuan', await api('getAcuan', false)); } catch (e) { if (page === id) $('.card').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  if (page !== id) return;
  const jud = id === 'stok' ? A.judulStok : A.judulHarga, R = H[id] = H[id] || (id === 'stok' ? [baru()] : [baru(), baru(), baru()]);
  const isian = id === 'stok' ? 'cdg' : 'cdfg', uang = id === 'harga' ? 'efh' : '';
  const unik = a => [...new Map(a.filter(x => x && x !== '-').map(x => [T(x), x])).values()].sort();
  const opt = a => a.map(x => `<option value="${esc(x)}">`).join('');
  $('.card').innerHTML = `<div class="tw"><table class="calc"><thead><tr>${jud.map(j => `<th>${esc(j)}</th>`).join('')}<th class="noprint"></th></tr></thead><tbody></tbody></table></div>
  <datalist id="lc">${opt(unik(A.baris.map(x => x[0])))}</datalist><datalist id="ld"></datalist>
  <div class="tools" style="justify-content:flex-start;margin:16px 0 0"><button class="btn" id="add">Tambah baris</button><button class="btn alt" id="prn">Unduh PDF</button><button class="btn alt" id="cxl">Unduh Excel</button><button class="btn alt" id="kos">Kosongkan</button></div>`;
  const hasil = tr => { const o = HITUNG[id](R[tr.dataset.r]);
    tr.querySelectorAll('[data-o]').forEach(td => { const v = o[td.dataset.o];
      td.innerHTML = o.salah ? (td.dataset.o === 'e' ? '<span class="tag r">Kode salah</span>' : '') : v === undefined || v === '' ? '' : uang.includes(td.dataset.o) ? rp(v) : num(v); }); };
  const gbr = () => { $('tbody').innerHTML = R.map((r, i) => `<tr data-r="${i}">${[...'cdefgh'].map((k, j) => isian.includes(k) ?
      `<td><input data-k="${k}" value="${esc(r[k])}" aria-label="${esc(jud[j])}" ${'cd'.includes(k) ? `list="l${k}"` : 'inputmode="decimal" data-angka'}></td>` : `<td class="o" data-o="${k}"></td>`).join('')}<td class="noprint"><button class="btn alt" data-x aria-label="Hapus baris">✕</button></td></tr>`).join('');
    $('tbody').querySelectorAll('tr').forEach(hasil); };
  gbr();
  hitung.ulang = () => { $('#lc').innerHTML = opt(unik(A.baris.map(x => x[0]))); $('tbody').querySelectorAll('tr').forEach(hasil); };
  $('tbody').oninput = e => { const tr = e.target.closest('tr'); R[tr.dataset.r][e.target.dataset.k] = e.target.value; hasil(tr); };
  $('tbody').addEventListener('focusin', e => { if (e.target.dataset.k !== 'd') return; const c = T(R[e.target.closest('tr').dataset.r].c);
    $('#ld').innerHTML = opt(unik(A.baris.filter(x => !c || T(x[0]) === c).map(x => x[1]))); });
  $('tbody').onclick = e => { const b = e.target.closest('[data-x]'); if (!b) return; R.splice(+b.closest('tr').dataset.r, 1); if (!R.length) R.push(baru()); gbr(); };
  $('#add').onclick = () => { R.push(baru()); gbr(); };
  $('#kos').onclick = () => { H[id] = null; hitung(id); };
  $('#prn').onclick = () => cetak(namaLampiran(id));
  $('#cxl').onclick = () => excel(namaLampiran(id), [{nama: 'Perbandingan ' + (id === 'stok' ? 'Stok' : 'Harga'), judul: jud, baris: R.filter(r => T(r.c) || T(r.d)).map(r => { const o = HITUNG[id](r); return [...'cdefgh'].map(k => { const v = isian.includes(k) ? ('cd'.includes(k) ? (k === 'c' ? namaItem(r) : r[k]) : keAngka(r[k])) : o.salah ? 'Kode salah' : o[k]; return v === null || v === undefined ? '' : v; }); })}], true);
}
/* ---- KM/HM HARIAN ---- */
let KM = null;
const hr = {mode: 'harian', periode: '', tgl: HARI, isi: {}, ket: {}, bulan: HARI.slice(0, 7), unit: null};
const beda = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), bulat = n => Math.round(n * 100) / 100;
const milik = u => KM.data.filter(x => T(x[1]) === T(u));
/* Pemakaian per hari = selisih dengan angka tanggal sebelumnya. */
const pakaiUnit = u => milik(u).map((x, i, a) => ({t: x[0], n: x[2], k: x[3] || '', p: i && x[2] >= a[i - 1][2] ? bulat(x[2] - a[i - 1][2]) : null, j: i ? beda(a[i - 1][0], x[0]) : 0}));
function rekapHarian() {
  return KM.unit.map(x => { const h = pakaiUnit(x.u).filter(y => y.t.slice(0, 7) === hr.bulan && y.p !== null), jalan = h.filter(y => y.p > 0).length, total = bulat(h.reduce((a, y) => a + y.p, 0));
    const isi = (KM.rencana.isi[hr.bulan] || {})[T(x.u)], ren = isi && typeof isi[1] === 'number' && isi[1] > 0 ? isi[1] : null;
    return {x: x, h: h, ren: ren, total: total, jalan: jalan, rata: jalan ? bulat(total / jalan) : 0, est: jalan ? bulat(total / jalan * x.hari) : 0}; });
}
async function harian() {
  kerangka('harian', tombolXl);
  try { if (!KM) pasang('harian', await api('getHarian', false)); } catch (e) { if (page === 'harian') $('.card').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  if (page !== 'harian') return;
  $('.card').outerHTML = '<div class="seg noprint" id="hsg" role="group" style="margin-bottom:14px;background:#fff"><button data-h="harian">Update KM/HM Harian</button><button data-h="rencana">Rencana Kerja Bulanan</button></div><section class="card utuh" id="hin"></section>';
  $('#uxl').onclick = () => excel('KM-HM Harian ' + USAHA[usaha].kode, lembarHarian());
  gHarian();
}
const lembarHarian = () => { const nm = namaBulan(hr.bulan);
  return [{nama: 'KM-HM terakhir', judul: ['NO. UNIT', 'JENIS', 'SATUAN', 'KM/HM TERAKHIR', 'TANGGAL'], baris: KM.unit.map(x => { const m = milik(x.u).pop(); return [x.u, x.jenis, x.satuan, m ? m[2] : x.aktual, m ? 'D:' + m[0] : '']; })},
    {nama: 'Rekap ' + nm, judul: JH, baris: barisRekap(rekapHarian())},
    {nama: 'Riwayat harian', judul: ['TANGGAL', 'NO. UNIT', 'SATUAN', 'KM/HM', 'PEMAKAIAN', 'SELISIH HARI', 'KETERANGAN'], baris: KM.unit.flatMap(x => pakaiUnit(x.u).map(y => ['D:' + y.t, x.u, x.satuan, y.n, y.p === null ? '' : y.p, y.j || '', y.k])).sort((a, z) => a[0] < z[0] ? 1 : a[0] > z[0] ? -1 : 0)}]; };
/* Kenaikan wajar per hari satu unit: 2x rata-ratanya dalam 60 hari terakhir, minimal batas umum. Sama dengan pemeriksaan di server. */
function wajarHari(x, t) { const l = milik(x.u).filter(d => d[0] < t && beda(d[0], t) <= 60), a = l[0], z = l[l.length - 1], h = l.length > 1 ? beda(a[0], z[0]) : 0; return Math.max((KM.wajar || {HM: 12, KM: 300})[x.satuan], h ? 2 * (z[2] - a[2]) / h : 0); }
function gInput() {
  const el = $('#hin'), terisi = KM.unit.filter(x => milik(x.u).some(y => y[0] === hr.tgl)).length;
  const info = KM.unit.map(x => { const m = milik(x.u), lalu = m.filter(y => y[0] < hr.tgl).pop(), kini = m.find(y => y[0] === hr.tgl), nanti = m.find(y => y[0] > hr.tgl);
    return {x: x, lalu: lalu, nanti: nanti, kini: kini ? kini[2] : null, awal: lalu ? lalu[2] : x.aktual}; });
  el.innerHTML = `<div class="baris"><label class="f" style="width:210px">TANGGAL<input type="date" id="htg" max="${HARI}" value="${hr.tgl}"></label><span class="lc ${terisi === KM.unit.length ? 'g' : ''}">${terisi} dari ${KM.unit.length} unit terisi</span></div>
  <form novalidate autocomplete="off"><div class="unit">${info.map((i, k) => `<div class="ku" data-i="${k}"><div class="kj"><b>${esc(i.x.u)}</b><span>${esc(i.x.jenis)}</span></div>
    <label class="f">${esc(i.x.satuan)}<input inputmode="decimal" data-angka name="u${k}" ${i.kini === null ? '' : `placeholder="Tersimpan ${num(i.kini)}"`} value="${esc(hr.isi[i.x.u] || '')}"></label>
    <div class="kk"><span>Terakhir ${i.awal === '' ? '-' : num(i.awal)}${i.lalu ? ' · ' + tgl(i.lalu[0]) : ''}</span><b data-s></b></div>
    ${i.awal === '' ? '' : `<button type="button" class="btn alt kecil" data-d>Tidak jalan</button>`}<label class="f ktr" hidden>KETERANGAN<input name="k${k}" maxlength="200" placeholder="Kenapa selisihnya jauh?" value="${esc(hr.ket[i.x.u] || '')}"></label></div>`).join('')}</div><p class="err" role="alert"></p><button class="btn">Finish</button> <button type="button" class="btn alt" id="hks">Hapus isian</button></form>${(l => l.length ? `<div class="kotak" style="margin-top:20px"><h4>Keterangan selisih KM/HM</h4><div class="tw"><table><thead><tr><th>TANGGAL</th><th>NO. UNIT</th><th class="n">KM/HM</th><th>KETERANGAN</th></tr></thead><tbody>${l.map(x => `<tr><td>${tgl(x[0])}</td><td><b>${esc(x[1])}</b></td><td class="n">${num(x[2])}</td><td>${esc(x[3])}</td></tr>`).join('')}</tbody></table></div></div>` : '')(KM.data.filter(x => x[3]).slice(-12).reverse())}`;
  $('#hks').onclick = () => { hr.isi = {}; hr.ket = {}; gInput(); };
  const fm = $('form', el), galat = (i, n) => {
    if (i.lalu && n < i.lalu[2]) return 'Lebih kecil dari angka terakhir'; if (i.nanti && n > i.nanti[2]) return 'Lebih besar dari ' + tgl(i.nanti[0]);
    return ''; };
  /* Angka yang terlalu jauh dari angka terakhir wajib diberi keterangan. */
  const jauh = (i, n) => { const m = wajarHari(i.x, hr.tgl); return i.lalu ? n - i.lalu[2] > m * beda(i.lalu[0], hr.tgl) || !!i.nanti && i.nanti[2] - n > m * beda(hr.tgl, i.nanti[0]) : i.awal !== '' && (n < i.awal || n - i.awal > m * 31) || !!i.nanti && i.nanti[2] - n > m * beda(hr.tgl, i.nanti[0]); };
  const segarkan = k => { const i = info[k], n = keAngka(fm.elements['u' + k].value), b = $(`[data-i="${k}"] [data-s]`, fm);
    const g = n === null ? '' : galat(i, n), d = n === null || i.awal === '' ? null : bulat(n - i.awal);
    const jh = n !== null && !g && jauh(i, n), kt = fm.elements['k' + k]; kt.parentNode.hidden = !jh; kt.closest('.ku').classList.toggle('jh', jh);
    b.className = g ? 'tag r' : ''; b.textContent = g || (d === null ? '' : (d < 0 ? '-' : '+') + num(Math.abs(d)) + ' ' + i.x.satuan); };
  info.forEach((_, k) => segarkan(k));
  $('#htg').onchange = e => { const v = e.target.value; if (!v || v > HARI) { e.target.value = hr.tgl; return; } hr.tgl = v; hr.isi = {}; hr.ket = {}; gInput(); };
  fm.oninput = e => { const k = +e.target.name.slice(1); e.target.classList.remove('bad'); $('.err', fm).textContent = ''; if (e.target.name[0] === 'k') { hr.ket[info[k].x.u] = e.target.value; return; } hr.isi[info[k].x.u] = e.target.value; segarkan(k); };
  fm.onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; const k = +b.closest('.ku').dataset.i, f = fm.elements['u' + k];
    f.value = hr.isi[info[k].x.u] = num(info[k].awal); f.classList.remove('bad'); segarkan(k); };
  fm.onsubmit = async e => {
    e.preventDefault();
    const nilai = {}, ket = {}, kosong = [], salah = [], tanpa = [];
    info.forEach((i, k) => { const f = fm.elements['u' + k], n = keAngka(f.value), g = n === null ? '' : galat(i, n), lewati = !f.value.trim();
      if (lewati) { f.classList.remove('bad'); return; }      // unit yang dikosongkan dilewati
      nilai[i.x.u] = n; f.classList.toggle('bad', n === null || !!g); if (n === null) kosong.push(i.x.u); else if (g) salah.push(i.x.u);
      else if (jauh(i, n)) { const kt = fm.elements['k' + k], t = kt.value.trim(); kt.classList.toggle('bad', !t); if (t) ket[i.x.u] = t; else tanpa.push(i.x.u); } });
    if (!Object.keys(nilai).length) { $('.err', fm).textContent = 'Belum ada angka baru yang diisi'; return; }
    if (kosong.length || salah.length || tanpa.length) { $('.err', fm).textContent = [kosong.length ? 'Lengkapi dulu: ' + kosong.join(', ') : '', salah.length ? 'Periksa lagi: ' + salah.join(', ') : '', tanpa.length ? 'Isi KETERANGAN: ' + tanpa.join(', ') : ''].filter(Boolean).join('. '); $('.bad', fm).focus(); return; }
    antrikan('simpanHarian', [hr.tgl, nilai, ket], 'KM/HM ' + tgl(hr.tgl) + ': ' + num(Object.keys(nilai).length) + ' unit');
    hr.isi = {}; hr.ket = {}; hr.bulan = hr.tgl.slice(0, 7); konfeti(); toast('KM/HM ' + tgl(hr.tgl) + ' tercatat'); gHarian();
  };
}
/* Rencana kerja bulanan, dengan rumus yang sama seperti tabel di sheet:
   rata-rata = TOTAL HM / TOTAL DAY, rata-rata kategori = AVERAGE per jenis, AVG All Unit = AVERAGE kolom kategori. */
function gRencana() {
  const el = $('#hin'), I = KM.rencana, U = KM.unit.filter(x => x.rencana), nl = v => typeof v === 'number' ? num(v) : '';
  hr.periode = hr.periode || I.periode || HARI.slice(0, 7);
  const isi = I.isi[hr.periode] || {}, th = +hr.periode.slice(0, 4), bl = +hr.periode.slice(5), y = +HARI.slice(0, 4), tahun = [...new Set([y - 1, y, y + 1, y + 2, th])].sort();
  const lain = Object.keys(I.isi).filter(p => p < hr.periode).sort().pop();
  el.innerHTML = `<div class="baris"><div class="dua"><label class="f">BULAN<select id="rb">${I.namaBulan.map((b, i) => `<option value="${i + 1}" ${bl === i + 1 ? 'selected' : ''}>${BULAN[i]}</option>`).join('')}</select></label><label class="f">TAHUN<select id="rt">${tahun.map(t => `<option ${t === th ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${Object.keys(isi).length ? '<span class="lc g">✓ Sudah diisi</span>' : '<span class="lc">Belum diisi</span>'}</div><div>${lain && !Object.keys(isi).length ? `<button type="button" class="btn alt kecil" id="rsl">Salin dari ${namaBulan(lain)}</button> ` : ''}<button class="btn alt kecil" id="rxl">Unduh Excel</button></div></div>
  <form novalidate autocomplete="off"><div class="tw"><table class="calc ren"><thead><tr><th>UNIT</th><th>${esc(I.judul[1])}</th><th id="rjt"></th><th>${esc(I.judul[0])}</th><th>${esc(I.judulKategori)}</th></tr></thead>
  <tbody>${U.map((x, k) => { const v = isi[T(x.u)] || []; return `<tr data-i="${k}"><td><b>${esc(x.u)}</b> <small>${x.satuan === 'HM' ? 'HM' : 'KM'}</small></td><td><input name="d${k}" aria-label="${esc(x.u + ' ' + I.judul[1])}" inputmode="decimal" data-angka value="${nl(v[0])}"></td><td><input name="t${k}" aria-label="${esc(x.u)} total" inputmode="decimal" data-angka value="${nl(v[1])}"></td><td class="o" data-a></td><td class="o" data-g></td></tr>`; }).join('') || '<tr><td colspan="5" class="empty">Belum ada unit</td></tr>'}</tbody>
  <tfoot><tr><td colspan="4"><b>AVG All Unit</b></td><td class="o" id="rall"></td></tr></tfoot></table></div><p class="err" role="alert"></p><button class="btn">Finish</button></form>`;
  const fm = $('form', el), baca = () => U.map((x, k) => ({x: x, hari: keAngka(fm.elements['d' + k].value), total: keAngka(fm.elements['t' + k].value)}));
  const rata = a => a.length ? a.reduce((p, q) => p + q, 0) / a.length : null, f = n => n === null ? '' : num(n), jml = new Date(th, bl, 0).getDate();
  const hasil = () => { const b = baca(); b.forEach(r => { r.avg = r.hari && r.total !== null ? r.total / r.hari : null; });
    b.forEach(r => { r.kat = rata(b.filter(y => y.x.jenis === r.x.jenis && y.avg !== null).map(y => y.total)); }); return b; };
  const judTotal = () => (/^TOTAL HM\b/i.test(I.judul[2]) ? 'TOTAL ' + (U.every(x => x.satuan === 'HM') ? 'HM' : 'KM/HM') : I.judul[2]) + ' ' + I.namaBulan[bl - 1] + ' ' + th;
  const segarkan = () => { const b = hasil(); b.forEach((r, k) => { const tr = $(`tr[data-i="${k}"]`, fm); $('[data-a]', tr).textContent = f(r.avg); $('[data-g]', tr).textContent = f(r.kat); });
    $('#rall').textContent = f(rata(b.filter(r => r.kat !== null).map(r => r.kat))); $('#rjt').textContent = judTotal(); };
  segarkan();
  $('#rb').onchange = $('#rt').onchange = () => { hr.periode = $('#rt').value + '-' + pad($('#rb').value); gRencana(); };
  if ($('#rsl')) $('#rsl').onclick = () => { U.forEach((x, k) => { const v = I.isi[lain][T(x.u)] || []; fm.elements['d' + k].value = nl(v[0]); fm.elements['t' + k].value = nl(v[1]); }); segarkan(); };
  fm.oninput = e => { e.target.classList.remove('bad'); $('.err', fm).textContent = ''; segarkan(); };
  $('#rxl').onclick = () => { const n = I.namaBulan[bl - 1] + ' ' + th; excel('Rencana Kerja ' + USAHA[usaha].kode + ' ' + n, [{nama: 'Rencana Kerja ' + n, judul: ['UNIT', I.judul[1], judTotal(), I.judul[0], I.judulKategori], baris: hasil().map(r => [r.x.u, r.hari, r.total, r.avg, r.kat].map(v => v === null ? '' : typeof v === 'number' ? bulat(v) : v))}]); };
  fm.onsubmit = async e => {
    e.preventDefault();
    const kosong = [], salah = [], kirim = {}, p = hr.periode;
    baca().forEach((r, k) => { const d = fm.elements['d' + k], t = fm.elements['t' + k], dg = r.hari !== null && (r.hari < 1 || r.hari > jml), tg = r.total !== null && r.hari !== null && !dg && (r.total < 0 || r.total > r.hari * KM.maks[r.x.satuan]);
      if (!d.value.trim() && !t.value.trim()) { d.classList.remove('bad'); t.classList.remove('bad'); return; }      // unit yang dikosongkan dilewati
      kirim[r.x.u] = {hari: r.hari, total: r.total}; d.classList.toggle('bad', r.hari === null || dg); t.classList.toggle('bad', r.total === null || tg);
      if (r.hari === null || r.total === null) kosong.push(r.x.u); else if (dg || tg) salah.push(r.x.u); });
    if (kosong.length || salah.length) { $('.err', fm).textContent = [kosong.length ? 'Lengkapi dulu: ' + kosong.join(', ') : '', salah.length ? 'Periksa lagi: ' + salah.join(', ') : ''].filter(Boolean).join('. '); $('.bad', el).focus(); return; }
    if (!Object.keys(kirim).length) { $('.err', fm).textContent = 'Belum ada unit yang diisi'; return; }
    antrikan('simpanRencana', [p, kirim], 'Rencana kerja ' + namaBulan(p)); hr.bulan = p; konfeti(); toast('Rencana kerja ' + namaBulan(p) + ' tercatat'); gHarian();
  };
}
function gHarian() {
  if (!boleh('km')) {      // hanya melihat
    $('#hsg').remove();
    $('#hin').innerHTML = `<div class="tw"><table><thead><tr><th>NO. UNIT</th><th>JENIS</th><th>SATUAN</th><th class="n">KM/HM TERAKHIR</th><th>TANGGAL</th></tr></thead><tbody>${KM.unit.map(x => { const m = milik(x.u).pop(), n = m ? m[2] : x.aktual; return `<tr><td><b>${esc(x.u)}</b></td><td>${esc(x.jenis)}</td><td>${esc(x.satuan)}</td><td class="n">${n === '' ? '-' : num(n)}</td><td>${m ? tgl(m[0]) : '-'}</td></tr>`; }).join('')}</tbody></table></div>`;
    return;
  }
  document.querySelectorAll('#hsg button').forEach(b => { b.classList.toggle('on', b.dataset.h === hr.mode); b.onclick = () => { hr.mode = b.dataset.h; gHarian(); }; });
  if (hr.mode === 'rencana') gRencana(); else gInput();
}
/* ---- Dashboard RENCANA KERJA UNIT ---- */
const barisRekap = R => R.map(r => [r.x.u, r.x.jenis, r.x.satuan, r.total, r.jalan, r.rata, r.est, r.ren === null ? '' : r.ren, r.ren && r.h.length ? Math.round(r.total / r.ren * 1000) / 10 : '']);
const JH = ['NO. UNIT', 'JENIS', 'SATUAN', 'TOTAL PEMAKAIAN', 'HARI KERJA', 'RATA-RATA PER HARI', 'ESTIMASI 1 BULAN', 'RENCANA KERJA', 'REALISASI (%)'];
function gRen(hidup) {
  const el = $('#ren'); if (!el) return;
  if (!KM) { el.innerHTML = '<div class="sk"></div>'; api('getHarian', false).then(x => { pasang('harian', x); if (page === 'dash' && D) gRen(true); }, e => { if ($('#ren') && e.message) $('#ren').innerHTML = `<p class="err">${esc(e.message)}</p>`; }); return; }
  const kini = HARI.slice(0, 7), R = rekapHarian(), nm = namaBulan(hr.bulan), P = R.find(r => r.x.u === hr.unit) || R.find(r => r.total) || R[0], jml = new Date(+hr.bulan.slice(0, 4), +hr.bulan.slice(5), 0).getDate();
  const jalan = hr.bulan < kini ? 1 : hr.bulan > kini ? 0 : +HARI.slice(8) / jml, B = R.filter(r => r.ren).map(r => ({r: r, p: r.total / r.ren * 100, ok: r.h.length ? r.total >= r.ren * jalan : null})), BA = B.filter(x => x.ok !== null);
  const hari = [...new Set(R.flatMap(r => r.h.map(y => y.t)))].sort().reverse(), batas = Object.keys(KM.rencana.isi).concat(kini).sort().pop(), rata = BA.length ? Math.round(BA.reduce((a, x) => a + x.p, 0) / BA.length * 10) / 10 : 0;
  el.innerHTML = `<div class="baris"><div class="geser"><button data-g="-1" aria-label="Bulan sebelumnya">‹</button><b class="bl">${nm}</b><button data-g="1" aria-label="Bulan berikutnya" ${hr.bulan >= batas ? 'disabled' : ''}>›</button></div></div>
  <div class="kpis diamkpi"><div class="kpi"><span>Unit punya rencana</span><strong>${B.length}</strong></div><div class="kpi"><span>Rata-rata realisasi</span><strong>${num(rata)}%</strong></div><div class="kpi"><span><i class="dot"></i>Sesuai target</span><strong>${B.filter(x => x.ok).length}</strong></div><div class="kpi"><span><i class="dot r"></i>Di bawah target</span><strong>${B.filter(x => x.ok === false).length}</strong></div></div>
  ${B.length ? `<div class="legend"><span><i class="dot"></i>Realisasi</span><span><i class="dot tr"></i>Rencana kerja</span>${jalan > 0 && jalan < 1 ? '<span><i class="grs"></i>Target sampai hari ini</span>' : ''}</div>
  <div class="bul ${hidup ? 'hidup' : ''}">${B.map((x, i) => `<button data-u="${esc(x.r.x.u)}" class="${x.r === P ? 'on' : ''}" style="--i:${i}" aria-label="${esc(x.r.x.u)}: realisasi ${num(x.r.total)} dari ${num(x.r.ren)} ${esc(x.r.x.satuan)}"><span><b>${esc(x.r.x.u)}</b><small>${esc(x.r.x.jenis)}</small></span><span class="trk"><i style="width:${Math.min(100, x.p).toFixed(1)}%"></i>${jalan > 0 && jalan < 1 ? `<em style="left:${(jalan * 100).toFixed(1)}%"></em>` : ''}</span><span class="nl"><b>${num(Math.round(x.p * 10) / 10)}%</b><small>${num(x.r.total)} / ${num(x.r.ren)} ${esc(x.r.x.satuan)}</small></span><span class="lc ${x.ok === null ? 'z' : x.ok ? 'g' : 'r'}">${x.ok === null ? 'Belum ada' : x.ok ? 'Sesuai' : 'Di bawah'}</span></button>`).join('')}</div>` : `<p class="empty">Rencana kerja ${nm} belum diisi</p>`}
  <div class="chart ${hidup ? 'hidup' : ''}" id="hgr"></div>
  <button class="btn alt kecil" id="hrc" aria-expanded="${!!hr.rinci}">${hr.rinci ? 'Tutup rincian' : 'Lihat rincian'}</button>
  ${hr.rinci ? `<div class="detail"><div class="tw"><table><thead><tr>${JH.map((j, i) => `<th class="${i > 2 ? 'n' : ''}">${j}</th>`).join('')}</tr></thead><tbody>${R.map(r => `<tr class="pilih ${r === P ? 'on' : ''}" data-u="${esc(r.x.u)}" tabindex="0"><td><b>${esc(r.x.u)}</b></td><td>${esc(r.x.jenis)}</td><td>${esc(r.x.satuan)}</td>${[r.total, r.jalan, r.rata, r.est].map(v => `<td class="n">${r.h.length ? num(v) : '-'}</td>`).join('')}<td class="n">${r.ren === null ? '-' : num(r.ren)}</td><td class="n">${r.ren && r.h.length ? num(Math.round(r.total / r.ren * 1000) / 10) + '%' : '-'}</td></tr>`).join('')}</tbody></table></div>
  ${hari.length ? `<div class="tw" style="margin-top:16px;max-height:360px"><table><thead><tr><th>TANGGAL</th>${R.map(r => `<th class="n">${esc(r.x.u)}<br><small>${esc(r.x.satuan)}</small></th>`).join('')}</tr></thead><tbody>${hari.map(t => `<tr><td>${tgl(t)}</td>${R.map(r => { const y = r.h.find(z => z.t === t); return `<td class="n">${y ? num(y.p) + (y.j > 1 ? ` <small>(${y.j} hari)</small>` : '') : '-'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>` : ''}</div>` : ''}`;
  el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { hr.bulan = geserBulan(hr.bulan, +b.dataset.g); gRen(true); });
  el.querySelectorAll('[data-u]').forEach(b => { b.onclick = () => { hr.unit = b.dataset.u; gRen(); }; if (b.tagName === 'TR') b.onkeydown = e => { if (e.key === 'Enter') b.click(); }; });
  $('#hrc').onclick = () => { hr.rinci = !hr.rinci; gRen(); };
  $('#hxl').onclick = () => excel('Rencana Kerja Unit ' + USAHA[usaha].kode, [{nama: 'Rekap ' + nm, judul: JH, baris: barisRekap(R)},
    {nama: 'Per hari ' + nm, judul: ['TANGGAL', 'NO. UNIT', 'SATUAN', 'KM/HM', 'PEMAKAIAN', 'SELISIH HARI'], baris: R.flatMap(r => pakaiUnit(r.x.u).filter(y => y.t.slice(0, 7) === hr.bulan).map(y => ['D:' + y.t, r.x.u, r.x.satuan, y.n, y.p === null ? '' : y.p, y.j || '']))}]);
  const g = $('#hgr');
  if (!P || !P.h.length) { g.innerHTML = P ? `<p class="empty">${esc(P.x.u)}: belum ada pemakaian harian di ${nm}</p>` : ''; return; }
  const W = 1040, L = W / jml, mx = Math.max(...P.h.map(y => y.p), 1);
  g.innerHTML = `<b>${esc(P.x.u)}</b> <span class="tag">${esc(P.x.satuan)} per hari</span><svg viewBox="0 0 ${W} 210" role="img" aria-label="Pemakaian ${esc(P.x.u)} per hari ${nm}"><path d="M0 184.5H${W}" stroke="#b9bfc7"/>${Array.from({length: jml}, (_, i) => { const y = P.h.find(z => +z.t.slice(8) === i + 1), x = i * L + 4, w = L - 8, t = y ? Math.max(y.p ? 3 : 0, y.p / mx * 145) : 0, k = Math.min(4, t);
    return (t ? `<g class="bar" style="--i:${i / 2}"><title>${tgl(y.t)}: ${num(y.p)} ${esc(P.x.satuan)}${y.j > 1 ? ' (' + y.j + ' hari)' : ''}</title><path fill="#0071e3" d="M${x} 184V${184 - t + k}q0-${k} ${k}-${k}h${w - 2 * k}q${k} 0 ${k} ${k}V184z"/><text class="v" x="${x + w / 2}" y="${177 - t}" text-anchor="middle">${num(y.p)}</text></g>` : '') + `<text x="${x + w / 2}" y="203" text-anchor="middle">${i + 1}</text>`; }).join('')}</svg>`;
}
/* ---- PURCHASE ORDER ---- */
let PT = {};      // kop surat dikirim server setelah masuk, tidak ditulis di sini karena file ini bisa dibaca umum
const BULAN_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const tglPanjang = (s, b) => +s.slice(8, 10) + ' ' + b[+s.slice(5, 7) - 1] + ' ' + s.slice(0, 4);
const jam = s => s ? tgl(s) + ' ' + s.slice(11, 16) : '';
const itemBaru = () => ({U: '', V: '', X: '', Y: '', Z: '', AA: '', AB: '', AF: '', AH: '', AS: '', dp: '0', dn: '0', AU: ''});
const poBaru = () => ({nomor: '', ref: '', dept: '', pic: '', aset: '', suplier: '', alamat: '', tlp: '', fax: '', hp: '', kirim: '', bayar: '', item: [itemBaru()], lampiran: {stok: [], harga: []}});
const MAKS_HAL = {stok: 5, harga: 15};
const LAMPIRAN = {stok: 'LAMPIRAN STOK', harga: 'LAMPIRAN PERBANDINGAN HARGA'};
const po = {cari: '', lamp: {}, jalan: {}, isi: {}, awal: null, daftar: null, f: poBaru(), lihat: null, kabar: null, saring: 'SEMUA'};
const OTO = ['alamat', 'tlp', 'fax', 'hp'];
const KEPALA = [['nomor', 'Nomor PO'], ['ref', 'Ref No. PR'], ['dept', 'Department'], ['pic', 'PIC Department'], ['aset', 'ASET'], ['suplier', 'Nama Supplier'], ['alamat', 'Alamat Supplier', 1], ['tlp', 'Tlp'], ['fax', 'Fax'], ['hp', 'No. Hp'], ['kirim', 'Alamat Kirim', 1], ['bayar', 'Tipe Pembayaran']];
const bulat2 = n => Math.round((n + 1e-9) * 100) / 100;
/* Nilai satu item, baik dari isian (teks) maupun dari server (angka). */
function hitungItem(i) {
  const a = v => typeof v === 'number' ? v : keAngka(v) || 0, bruto = a(i.AF) * a(i.AS), dn = a(i.dn), jumlah = bulat2(bruto - dn);
  return {qty: a(i.AF), harga: a(i.AS), dp: a(i.dp), dn: dn, bruto: bruto, jumlah: jumlah, ppn: T(i.AU) === 'YES' ? bulat2(jumlah * .11) : 0};
}
function formatPO(p) {
  const h = p.item.map(hitungItem), sub = bulat2(h.reduce((a, x) => a + x.jumlah, 0)), ppn = bulat2(h.reduce((a, x) => a + x.ppn, 0)), t = p.tgl || HARI, br = s => esc(s || '').replace(/\n/g, '<br>');
  const uang = n => `<span class="uang"><i>Rp</i><i>${n ? num(Math.round(n)) : '-'}</i></span>`, n = v => v ? num(v) : '';
  const baris = p.item.map((i, k) => { const x = h[k]; return `<tr><td class="c">${k + 1}</td><td>${esc(i.V || '')}</td><td>${esc(i.Z || '')}</td><td>${esc(i.Y || '')}</td><td class="c">${esc(i.X || '')}</td><td class="c">${n(x.qty)}</td><td class="c">${esc(i.AH || '')}</td><td class="r">${n(x.harga)}</td><td class="c">${n(x.dp)}</td><td class="r">${n(x.dn)}</td><td class="r">${n(Math.round(x.ppn))}</td><td class="r">${n(Math.round(x.jumlah))}</td></tr>`; });
  while (baris.length < 2) baris.push(`<tr><td class="c">${baris.length + 1}</td>${'<td></td>'.repeat(11)}</tr>`);
  const setuju = p.status === 'DISETUJUI', tolak = p.status === 'DITOLAK';
  return `<div class="po"><div class="garis"></div>
  <table class="k1"><tr><td class="kop"><img alt="" src="${esc(po.awal ? po.awal.logo : '')}"><div><b>${PT.nama}</b><em>${PT.bidang}</em>${PT.alamat}</div></td><td class="jd">PURCHASE ORDER</td>
  <td class="no"><table><tr><td><b>Nomor PO</b></td><td><b>: ${esc(p.nomor || '')}</b></td></tr><tr><td>Ref No. PR</td><td>: ${esc(p.ref || '')}</td></tr><tr><td>Tgl PO</td><td>: ${tglPanjang(t, BULAN_EN)}</td></tr><tr><td>Department</td><td>: ${esc(p.dept || '')}</td></tr><tr><td>PIC Department</td><td>: ${esc(p.pic || '')}</td></tr></table></td></tr></table>
  <table class="k2"><tr><td rowspan="4" class="yth">Kepada Yth :<div><b>${esc(p.suplier || '')}</b><br>${br(p.alamat)}<br><br>Tlp : ${esc(p.tlp || '-')}<br>Fax : ${esc(p.fax || '-')}<br>No. Hp : ${esc(p.hp || '-')}</div></td><th>Informasi Perpajakan</th><th class="l">Note Pengiriman</th></tr>
  <tr><td rowspan="3">NPWP : ${PT.npwp}<br><br>Nama : ${PT.pajak}<br><br>Alamat : ${PT.alamatPajak}</td><td class="isi">${br(p.kirim)}</td></tr><tr><th class="l">Keterangan</th></tr><tr><td class="isi">${br(p.bayar)}</td></tr></table>
  <table class="k3"><colgroup>${[2.8, 20.5, 11, 12.5, 8.9, 4.2, 4.5, 8.7, 3, 6.9, 8, 9].map(w => `<col style="width:${w}%">`).join('')}</colgroup><thead><tr><th rowspan="2">No.</th><th rowspan="2">URAIAN</th><th rowspan="2">Ukuran</th><th rowspan="2">Part Number</th><th rowspan="2">FOR UNIT</th><th rowspan="2">Qty</th><th rowspan="2">Satuan</th><th rowspan="2">HARGA SATUAN</th><th colspan="2">Discount</th><th rowspan="2">PPN 11%</th><th rowspan="2">AMOUNT</th></tr><tr><th>%</th><th>Nominal</th></tr></thead><tbody>${baris.join('')}</tbody></table>
  <div class="bawah"><table class="k4"><tr><td>Sub Total</td><td>${uang(sub)}</td></tr><tr><td>PPN 11%</td><td>${uang(ppn)}</td></tr><tr><td><b>Grand Total</b></td><td><b>${uang(sub + ppn)}</b></td></tr></table>
  <div class="tt">${PT.kota}, ${tglPanjang(t, BULAN)}<br>Hormat Kami,<div class="cap">${p.cap ? `<img class="cp" alt="" src="${esc(p.cap)}">` : ''}${p.ttd ? `<img class="td" alt="" src="${esc(p.ttd)}">` : ''}</div>${setuju ? `<u><b>${esc(p.putusOleh)}</b></u><small>Disetujui ${jam(p.putusWaktu)}</small>` : tolak ? '<b>DITOLAK</b>' : '( .................................... )'}</div></div></div>`;
}
/* Perkecil tampilan PO agar muat di layar; di HP tetap terbaca dan bisa digeser. Cetakan selalu ukuran penuh. */
const pasPO = () => document.querySelectorAll('.pow').forEach(w => w.style.setProperty('--z', Math.max(.6, Math.min(1.15, (w.clientWidth - 30) / 1056)).toFixed(3)));
addEventListener('resize', pasPO);
const boleh = r => !!saya && saya.peran.includes(r);
const lencana = s => `<span class="lc ${s === 'DISETUJUI' ? 'g' : s === 'DITOLAK' ? 'r' : ''}">${s === 'MENUNGGU' ? 'MENUNGGU APPROVAL' : s}</span>`;
function pakaiDaftar(d) {
  hakBaru(d.saya);
  pasang('daftar', d.po);
}
async function muatDaftar() { pakaiDaftar(await api('daftarPO')); }
/* PO yang pernah dibuka tidak diminta lagi selama status dan filenya belum berubah. */
async function ambilPO(id) {
  const r = po.daftar.find(x => x.id === id), a = po.isi[id];
  if (a && r && a.status === r.status && (a.file || '') === (r.file || '')) return a;
  if (!po.jalan[id]) po.jalan[id] = (s => api('lihatPO', id).then(x => { if (saya === s) po.isi[id] = x; return x; }))(saya).finally(() => delete po.jalan[id]);
  return po.jalan[id];
}
/* PO yang menunggu dan yang terbaru diambil lebih dulu di belakang layar, jadi langsung terbuka saat diklik. */
function siapkanPO() {
  clearTimeout(siapkanPO.t); siapkanPO.t = setTimeout(async () => {
    if (!saya || !po.daftar || document.hidden || !tampilMenu('pembelian') && !tampilMenu('approval')) return;
    const siapa = saya, perlu = [...po.daftar.filter(x => x.status === 'MENUNGGU'), ...po.daftar.filter(x => x.status !== 'MENUNGGU')].filter(x => { const a = po.isi[x.id]; return !a || a.status !== x.status || (a.file || '') !== (x.file || ''); }).slice(0, 12).map(x => x.id);
    try { if (perlu.length) { const r = await api('lihatBanyakPO', perlu); if (saya !== siapa) return; Object.keys(r).forEach(id => po.isi[id] = r[id]); }
      if (tampilMenu('approval')) for (const x of po.daftar.filter(x => x.status === 'MENUNGGU').slice(0, 3)) { if (saya !== siapa) return; await ambilLampiran(x.id); } } catch (e) {}
  }, 1200);
}
/* Begitu tombolnya disentuh atau dilewati kursor, isinya mulai diambil. */
['pointerover', 'touchstart'].forEach(n => document.addEventListener(n, e => { const b = e.target.closest && e.target.closest('[data-po]'); if (!b || b.disabled || !po.daftar) return; const id = b.dataset.po; if (!po.daftar.some(x => x.id === id)) return; ambilPO(id).then(p => { if (p.lampiran && p.lampiran.stok + p.lampiran.harga) ambilLampiran(id).catch(() => {}); }, () => {}); }, {passive: true}));
/* Daftar dari perangkat ditampilkan dulu; layar hanya digambar ulang bila isinya berubah. */
/* File PDF disimpan di belakang layar supaya tombol Setujui tidak menunggu. */
function arsip(id) {
  return api('arsipPO', id).then(r => { pakaiDaftar(r.daftar); po.isi[id] = r.po; if (page === 'pembelian') gDaftarPO(); });
}
function tabelPO(b, aksi, file) {
  return b.length ? `<div class="tw"><table><thead><tr><th>NOMOR PO</th><th>SUPPLIER</th><th class="n">GRAND TOTAL</th><th>DIAJUKAN OLEH</th><th>TGL DIAJUKAN</th><th>STATUS</th><th>DIPUTUSKAN OLEH</th><th>TGL APPROVAL</th>${file ? '<th>FILE PO</th>' : ''}<th></th></tr></thead><tbody>${b.map(x => `<tr><td><b>${esc(x.nomor)}</b></td><td>${esc(x.suplier)}</td><td class="n">${rp(x.total)}</td><td>${esc(x.oleh)}</td><td>${jam(x.waktu)}</td><td>${lencana(x.status)}${x.catatan ? `<br><small>${esc(x.catatan)}</small>` : ''}</td><td>${esc(x.putusOleh || '-')}</td><td>${jam(x.putusWaktu) || '-'}</td>${file ? `<td>${/^https:/.test(x.file) ? `<a class="tdrive" target="_blank" rel="noopener" href="${esc(x.file)}">Buka PDF</a>` : x.status === 'DISETUJUI' && boleh('ajukan') ? `<button class="btn alt kecil" data-arsip="${esc(x.id)}">Simpan ke Drive</button>` : '-'}</td>` : ''}<td><button class="btn alt kecil" data-po="${esc(x.id)}">${aksi}</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">Belum ada Purchase Order</p>';
}
/* Hasil notifikasi: yang belum terkirim otomatis bisa dikirim lewat WhatsApp dengan satu klik. */
function htmlKabar(k, kosong) {
  if (!k) return '';
  if (!k.length) return `<div class="kabar">${kosong}</div>`;
  const ok = k.filter(x => x.terkirim), blm = k.filter(x => !x.terkirim);
  return `<div class="kabar">${ok.length ? `<span class="tag g">✓ WA terkirim ke ${esc(ok.map(x => x.nama).join(', '))}</span>` : ''}${blm.map(x => `<a class="btn kecil wa" target="_blank" rel="noopener" href="https://wa.me/${esc(x.wa)}?text=${encodeURIComponent(x.pesan)}">Kirim WA ke ${esc(x.nama)}</a>`).join('')}</div>`;
}
async function halamanPO() {
  kerangka('pembelian');
  try { await Promise.all([po.awal || api('awalPO').then(x => pasang('po', x)), po.daftar || muatDaftar()]); }
  catch (e) { if (page === 'pembelian') $('.card').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  if (page !== 'pembelian') return;
  $('.card').outerHTML = `${boleh('ajukan') ? '<section class="card utuh noprint" id="pof"></section>' : ''}<section class="card utuh" id="pov"></section><section class="card utuh noprint" id="pod"></section><section class="card utuh noprint" id="por" hidden></section>`;
  if (boleh('ajukan')) { gFormPO(); ambilUrut(); }
  gLihatPO(); gDaftarPO(); gResumePO();
}
/* KODE PAKAI mengikuti rumus sheet PURCHASE: KODE AKUN dari sheet NAMA AKUN dan nomor urut baris berikutnya. */
const kodePO = (i, k) => T(i.U) && T(i.V) && po.awal.kode && po.urut ? (po.awal.kode[T(String(i.U).trim() + String(i.V).trim())] || 'Blm diinput') + '-WLN' + (po.urut + k) + '-BA' : '';
const isiKode = () => document.querySelectorAll('[data-kd]').forEach(i => { const x = po.f.item[i.dataset.kd]; if (x) i.value = kodePO(x, +i.dataset.kd); });
const ambilUrut = () => api('nomorKode').then(n => { po.urut = n; isiKode(); }, () => {});
function gFormPO() {
  const el = $('#pof'), F = Object.fromEntries(po.awal.form.map(x => [x.id, x])), f = po.f;
  if (F.S.pilihan.length === 1) f.aset = F.S.pilihan[0];
  const pilih = (n, d, v) => `<select name="${n}">${d.pilihan.length === 1 ? '' : '<option value="">Pilih</option>'}${d.pilihan.map(x => x.trim()).map(x => `<option ${T(x) === T(v) ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
  const teksnya = (n, v, e) => `<input name="${n}" value="${esc(v)}" ${e || ''}>`;
  el.innerHTML = `<form novalidate autocomplete="off"><div class="grid">${KEPALA.map(([k, j, luas]) => `<label class="f ${luas ? 'luas' : ''}">${esc(k === 'aset' ? F.S.judul : j)}${k === 'aset' ? pilih('aset', F.S, f.aset) : k === 'suplier' ? teksnya(k, f[k], 'list="lsup" placeholder="Ketik lalu pilih"') : luas ? `<textarea name="${k}" rows="2">${esc(f[k])}</textarea>` : teksnya(k, f[k], k === 'nomor' ? 'placeholder="179 / MNC - PO / WLN / XII / 26"' : k === 'ref' ? 'placeholder="202 / PR - MNC / WLN / XII / 26"' : '')}${OTO.includes(k) ? '<small class="oto">Tidak usah diisi, otomatis dari Nama Supplier</small>' : ''}</label>`).join('')}</div>
  <datalist id="lsup">${pil(F.T.pilihan)}</datalist><datalist id="lkat">${pil(F.U.pilihan)}</datalist><datalist id="lunit">${pil(po.awal.unit)}</datalist>
  ${f.item.map((i, k) => `<fieldset data-i="${k}"><legend>Item ${k + 1}</legend>${f.item.length > 1 ? '<button type="button" class="btn alt kecil hps" data-hapus>Hapus</button>' : ''}<div class="grid kecilg">
    ${[['U', 'list="lkat" placeholder="Ketik lalu pilih"'], ['V'], ['Z'], ['Y'], ['X', 'list="lunit"', 'FOR UNIT'], ['AA'], ['AB'], ['AF', 1], ['AH'], ['AS', 1], ['dp', 1, 'DISCOUNT %'], ['dn', 1, 'DISCOUNT NOMINAL'], ['AU']].map(([c, e, j]) => `<label class="f">${esc(j || F[c].judul)}${F[c] && F[c].pilihan && c !== 'U' ? pilih(c, F[c], i[c]) : teksnya(c, i[c], e === 1 ? 'inputmode="decimal" data-angka' : e)}${c === 'dp' ? '<small class="oto">Otomatis bila DISCOUNT NOMINAL diisi</small>' : c === 'dn' ? '<small class="oto">Otomatis bila DISCOUNT % diisi</small>' : ''}</label>`).join('')}<label class="f">KODE PAKAI<input data-kd="${k}" readonly tabindex="-1" value="${esc(kodePO(i, k))}"><small class="oto">Terisi otomatis</small></label></div></fieldset>`).join('')}
  <button type="button" class="btn alt" id="tamb">Tambah item</button><div class="lampg" id="lmp"></div><p class="err" role="alert"></p><button class="btn" id="fin">Finish</button></form>`;
  const fm = $('form', el);
  gLampiran();
  fm.oninput = e => {
    const i = e.target, n = i.name, fs = i.closest('fieldset');
    if (i.type === 'file') return;
    i.classList.remove('bad'); $('.err', fm).textContent = '';
    if (fs) { const x = f.item[fs.dataset.i]; x[n] = i.value; if (n === 'U' || n === 'V') isiKode();
      if (['AF', 'AS', 'dp', 'dn'].includes(n)) { const br = hitungItem(x).bruto, isi = (c, v) => { x[c] = v === '' ? '' : num(v); $(`[name=${c}]`, fs).value = x[c]; }, kosong = !i.value.trim();
        if (n === 'dn') isi('dp', kosong ? '' : br ? bulat2((keAngka(x.dn) || 0) / br * 100) : 0);
        else if (n === 'dp') isi('dn', kosong ? '' : bulat2(br * (keAngka(x.dp) || 0) / 100));
        else if (keAngka(x.dp)) isi('dn', kosong ? '' : bulat2(br * keAngka(x.dp) / 100)); }
    } else { f[n] = i.value;
      if (n === 'suplier') { const d = po.awal.suplier[T(i.value)], habis = !i.value.trim();
        OTO.forEach((k, z) => { if (d) { f[k] = d[z] || '-'; } else if (habis || (f.oto || {})[k]) f[k] = ''; else return; fm.elements[k].value = f[k]; fm.elements[k].classList.remove('bad'); });
        f.oto = d ? Object.fromEntries(OTO.map(k => [k, 1])) : {}; }
      else if (f.oto && f.oto[n]) f.oto[n] = 0; }
    clearTimeout(gLihatPO.t);
    if (po.lihat) { po.lihat = null; po.kabar = null; gLihatPO(); } else gLihatPO.t = setTimeout(() => { const w = $('#pov .pow'); if (w) w.innerHTML = formatPO(po.f); }, 180);
  };
  fm.onclick = e => { const h = e.target.closest('[data-hapus]'); if (h) { f.item.splice(+h.closest('fieldset').dataset.i, 1); gFormPO(); po.lihat = null; gLihatPO(); } };
  $('#tamb').onclick = () => { if (f.item.length >= 30) return; f.item.push(itemBaru()); gFormPO(); gLihatPO(); const a = el.querySelectorAll('fieldset'); $('input', a[a.length - 1]).focus(); };
  fm.onsubmit = async e => {
    e.preventDefault();
    const kurang = [], cek = (i, ok, n) => { i.classList.toggle('bad', !ok); if (!ok) kurang.push(n); }, ada = (d, v) => d.pilihan.some(x => T(x) === T(v));
    KEPALA.forEach(([k, j]) => cek(fm.elements[k], f[k].trim() && (k !== 'suplier' || ada(F.T, f[k])), j));
    el.querySelectorAll('fieldset').forEach((fs, k) => { const x = f.item[k], h = hitungItem(x);
      ['U', 'V', 'Z', 'Y', 'X', 'AA', 'AB', 'AF', 'AH', 'AS', 'dp', 'dn', 'AU'].forEach(c => { const v = String(x[c]).trim();
        cek($(`[name=${c}]`, fs), v && (c !== 'U' || ada(F.U, v)) && (!['AF', 'AS', 'dp', 'dn'].includes(c) || keAngka(v) !== null && keAngka(v) >= 0) && (c !== 'AF' || h.qty > 0) && (c !== 'dn' || h.dn <= h.bruto), `Item ${k + 1} ${c === 'X' ? 'FOR UNIT' : c === 'dp' ? 'DISCOUNT %' : c === 'dn' ? 'DISCOUNT NOMINAL' : F[c].judul}`); }); });
    Object.keys(LAMPIRAN).forEach(j => cek($(`[data-lj=${j}]`, fm), adaLampiran(f.lampiran[j]), LAMPIRAN[j]));
    if (kurang.length) { $('.err', fm).textContent = 'Lengkapi dulu: ' + kurang.join(', '); const t = $('.bad', fm); t.focus(); t.scrollIntoView({block: 'center'}); return; }
    const {oto, ...isi} = f, siapa = saya;
    antrikan('ajukanPO', [{...isi, item: f.item.map(x => ({...x, ...Object.fromEntries(['AF', 'AS', 'dp', 'dn'].map(c => [c, keAngka(x[c])]))}))}], 'Purchase Order ' + f.nomor, {mem: 1, tambah: {f: f, beres: r => {
      if (saya !== siapa) return;
      if (!r) { muatDaftar().then(() => page === 'pembelian' && gDaftarPO(), () => {}); return toast('Purchase Order ' + f.nomor + ' diajukan'); }
      if (Array.isArray(f.lampiran.stok) && Array.isArray(f.lampiran.harga)) po.lamp[r.po.id] = f.lampiran;
      pakaiDaftar(r.daftar); po.isi[r.po.id] = r.po; if (po.urut) po.urut += r.po.item.length; ambilUrut();
      toast('Purchase Order ' + r.po.nomor + ' diajukan' + (r.asing.length ? '. Belum ada di sheet NAMA AKUN: ' + r.asing.join(', ') : ''));
      if (page === 'pembelian') { gDaftarPO(); if (!po.lihat && !T(po.f.nomor)) { po.lihat = r.po; po.kabar = r.kabar; gLihatPO(); } }
    }}});
    po.f = poBaru(); po.lihat = null; konfeti(); toast('Purchase Order ' + f.nomor + ' sedang dikirim'); gFormPO(); gLihatPO(); gDaftarPO(); scrollTo({top: 0, behavior: 'instant'});
  };
}
/* ---- Lampiran PO: gambar atau PDF, disimpan sebagai gambar per halaman ---- */
const adaLampiran = l => Array.isArray(l) ? l.length > 0 : !!(l && l.dari);
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/';
let pdfSiap = null;
/* Pembaca PDF hanya diambil saat ada file PDF, dan isinya dicocokkan dengan sidik jari yang tetap. */
function siapkanPdf() {
  return pdfSiap = pdfSiap || (async () => {
    await new Promise((ok, no) => { const e = document.createElement('script'); e.src = PDFJS + 'pdf.min.js'; e.integrity = 'sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e'; e.crossOrigin = 'anonymous'; e.onload = ok; e.onerror = () => no(new Error('Pembaca PDF tidak bisa dimuat. Unggah gambar JPG atau PNG.')); document.head.append(e); });
    const w = await (await fetch(PDFJS + 'pdf.worker.min.js', {integrity: 'sha384-SnzOobpRMLXZ52iJvZm/C0fYw0OQemTXzTjIsdsfMcrCtCEe9qgzxTd3RSklO5x2'})).blob();
    pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([w], {type: 'text/javascript'}));
    return pdfjsLib;
  })().catch(e => { pdfSiap = null; throw e; });
}
/* Gambar ke JPEG yang cukup kecil untuk dikirim. */
function keJpeg(gbr, w, h) {
  for (let sisi = 1500, q = .62; ; sisi *= .9, q = Math.max(.5, q - .03)) {      // tulisan tetap terbaca di A4, ukuran file sekecil mungkin
    const k = Math.min(1, sisi / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(gbr, 0, 0, c.width, c.height);
    const d = c.toDataURL('image/jpeg', q); if (d.length < 330000 || sisi < 1000) return d;
  }
}
async function bacaLampiran(file) {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    const lib = await siapkanPdf(); let d;
    try { d = await lib.getDocument({data: await file.arrayBuffer(), isEvalSupported: false}).promise; } catch (e) { throw new Error('PDF tidak bisa dibuka'); }
    if (d.numPages > 15) throw new Error('Maksimal 15 halaman');
    const hasil = [];
    for (let i = 1; i <= d.numPages; i++) { const p = await d.getPage(i), a = p.getViewport({scale: 1}), v = p.getViewport({scale: 1500 / Math.max(a.width, a.height)}), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; await p.render({canvasContext: c.getContext('2d'), viewport: v}).promise; hasil.push(keJpeg(c, c.width, c.height)); }
    d.destroy(); return hasil;
  }
  if (!/^image\//.test(file.type)) throw new Error('Pakai file PDF, JPG, atau PNG');
  const u = URL.createObjectURL(file), im = new Image();
  try { im.src = u; await im.decode(); return [keJpeg(im, im.naturalWidth, im.naturalHeight)]; } catch (e) { throw new Error('Gambar tidak bisa dibuka'); } finally { URL.revokeObjectURL(u); }
}
function gLampiran() {
  const el = $('#lmp'), L = po.f.lampiran; if (!el) return;
  el.innerHTML = Object.keys(LAMPIRAN).map(j => { const l = L[j], ada = adaLampiran(l);
    return `<div class="lampi ${ada ? 'ada' : ''}" data-lj="${j}" tabindex="-1"><b>${LAMPIRAN[j]}</b>${ada ? `<div class="mn">${Array.isArray(l) ? l.map((g, i) => `<figure><img alt="Halaman ${i + 1}" src="${esc(g)}"><button type="button" data-lx="${j},${i}" aria-label="Hapus halaman ${i + 1}">✕</button></figure>`).join('') : '<span class="tag g">✓ Memakai lampiran PO yang ditolak</span>'}</div><div class="atas2">${Array.isArray(l) && l.length < MAKS_HAL[j] ? `<label class="btn kecil tbh"><span>Tambah file</span><input type="file" accept="application/pdf,image/*" multiple data-lf="${j}" aria-label="Tambah ${LAMPIRAN[j]}"></label>` : ''}<button type="button" class="btn alt kecil" data-lh="${j}">Hapus semua</button></div>` : `<label class="unggah"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/></svg><span>Pilih file PDF, JPG, atau PNG</span><input type="file" accept="application/pdf,image/*" multiple data-lf="${j}" aria-label="${LAMPIRAN[j]}"></label>`}</div>`; }).join('');
  const selesai = () => { gLampiran(); if (!po.lihat) tampilLampiran($('#pov .lam'), null); };
  el.querySelectorAll('[data-lx]').forEach(b => b.onclick = () => { const [j, i] = b.dataset.lx.split(','); L[j].splice(+i, 1); selesai(); });
  el.querySelectorAll('[data-lh]').forEach(b => b.onclick = () => { L[b.dataset.lh] = []; selesai(); });
  el.querySelectorAll('[data-lf]').forEach(i => i.onchange = async () => { const j = i.dataset.lf, k = i.closest('.lampi'), err = $('#pof .err'); if (!i.files.length) return;
    k.classList.remove('bad'); $('span', i.closest('label')).textContent = 'Membaca file…'; err.textContent = '';
    try { const h = []; for (const f of i.files) h.push(...await bacaLampiran(f)); const semua = (Array.isArray(L[j]) ? L[j] : []).concat(h); if (semua.length > MAKS_HAL[j]) throw new Error('Maksimal ' + MAKS_HAL[j] + ' halaman'); L[j] = semua; selesai(); }
    catch (e) { gLampiran(); err.textContent = LAMPIRAN[j] + ': ' + e.message; } });
}
async function ambilLampiran(id) { if (po.lamp[id]) return po.lamp[id]; const k = 'l' + id; if (!po.jalan[k]) po.jalan[k] = (s => api('lampiranPO', id).then(x => { if (saya === s) po.lamp[id] = x; return x; }))(saya).finally(() => delete po.jalan[k]); return po.jalan[k]; }
/* Halaman lampiran di bawah PO. p: PO tersimpan; null: yang sedang diisi. */
async function tampilLampiran(el, p) {
  if (!el) return;
  const L = po.f.lampiran, id = p ? p.id : (L.stok.dari || L.harga.dari), jml = p && p.lampiran ? p.lampiran.stok + p.lampiran.harga : 0, no = p ? p.nomor : po.f.nomor, isi = a => {
    el.innerHTML = Object.keys(LAMPIRAN).map(j => (a[j] || []).map((g, i, n) => `<figure><figcaption><b>${LAMPIRAN[j]}</b><span>${p ? 'PO ' + esc(no) : ''}${n.length > 1 ? ' · ' + (i + 1) + ' / ' + n.length : ''}</span></figcaption><img alt="${LAMPIRAN[j]} halaman ${i + 1}" src="${esc(g)}"></figure>`).join('')).join(''); };
  if (p && !jml && p.lampiran && p.lampiran.pdf && /^https:/.test(p.file)) { el.innerHTML = `<p class="empty noprint">Lampiran sudah menyatu di <a class="tdrive" target="_blank" rel="noopener" href="${esc(p.file)}">file PDF Purchase Order</a></p>`; return; }
  if (p && !jml || !p && !adaLampiran(L.stok) && !adaLampiran(L.harga)) { el.innerHTML = ''; return; }
  if (!p && !id) return isi(L);
  if (!po.lamp[id]) el.innerHTML = '<p class="empty">Memuat lampiran…</p>';
  try { const a = await ambilLampiran(id); if (el.isConnected) isi(p ? a : Object.fromEntries(Object.keys(LAMPIRAN).map(j => [j, Array.isArray(L[j]) ? L[j] : a[j]]))); }
  catch (e) { if (el.isConnected) el.innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}
/* Pencarian daftar PO: nomor, supplier, pengaju, status, dan tanggal. */
const cocokPO = q => { const k = T(q).split(/\s+/).filter(Boolean); return x => { const t = T([x.nomor, x.suplier, x.oleh, x.status === 'MENUNGGU' ? 'MENUNGGU APPROVAL BELUM' : x.status, x.putusOleh, x.catatan, jam(x.waktu), jam(x.putusWaktu), Math.round(x.total), num(Math.round(x.total))].join(' ')); return k.every(z => t.includes(z)); }; };
function gLihatPO() {
  clearTimeout(gLihatPO.t);
  const el = $('#pov'), p = po.lihat;
  if (!el) return;
  if (!p && !boleh('ajukan')) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<div class="baris noprint"><div>${p ? `<b>${esc(p.nomor)}</b> ${lencana(p.status)}` : '<b>Pratinjau</b>'}</div><div style="display:flex;gap:8px">${p && p.status === 'DITOLAK' && boleh('ajukan') ? '<button class="btn alt kecil" id="pbk">Perbaiki dan ajukan lagi</button>' : ''}${p && p.status === 'DISETUJUI' && p.item.some(x => x.E) ? '<button class="btn alt kecil" id="pbc">Cetak barcode</button>' : ''}<button class="btn kecil" id="pct"${!p && po.sembunyi ? ' hidden' : ''}>Cetak / PDF</button><button class="btn alt kecil" id="ptt">${p ? 'Tutup' : po.sembunyi ? 'Tampilkan' : 'Sembunyikan'}</button></div></div><div class="noprint" id="plb" hidden></div>
  <div class="noprint">${p ? htmlKabar(po.kabar, 'Belum ada penerima notifikasi WA.') : ''}</div><div class="pow"${!p && po.sembunyi ? ' hidden' : ''}>${formatPO(p || po.f)}</div><div class="lam"${!p && po.sembunyi ? ' hidden' : ''}></div>`;
  pasPO();
  $('#ptt').onclick = () => { if (p) { po.lihat = null; po.kabar = null; gLihatPO(); const d = $('#pod'); if (d) d.scrollIntoView({block: 'start'}); } else { po.sembunyi = !po.sembunyi; gLihatPO(); } };
  const siap = tampilLampiran($('.lam', el), p);
  $('#pct').onclick = async e => { const tb = e.target; tb.disabled = true; await siap; await Promise.all([...el.querySelectorAll('.lam img')].map(i => i.decode().catch(() => {}))); tb.disabled = false; if (!po.lihat) $('.pow', el).innerHTML = formatPO(po.f); cetak(namaBersih('PO ' + ((p || po.f).nomor || '')), 'cetakpo'); };
  if ($('#pbc')) $('#pbc').onclick = () => gLabelPO(p);
  if ($('#pbk')) $('#pbk').onclick = () => { const b = poBaru(); KEPALA.forEach(([k]) => b[k] = String(p[k])); if (p.lampiran) Object.keys(LAMPIRAN).forEach(j => { if (p.lampiran[j]) b.lampiran[j] = {dari: p.id}; }); b.item = p.item.map(x => Object.fromEntries(Object.keys(itemBaru()).map(c => [c, typeof x[c] === 'number' ? num(x[c]) : String(x[c])]))); po.f = b; po.lihat = null; gFormPO(); gLihatPO(); $('#pof').scrollIntoView(); };
}
/* Unduhan PO mengikuti pencarian dan status yang sedang tampil. */
const JPO = ['NOMOR PO', 'TGL PO', 'SUPPLIER', 'GRAND TOTAL', 'DIAJUKAN OLEH', 'TGL DIAJUKAN', 'STATUS', 'DIPUTUSKAN OLEH', 'TGL APPROVAL', 'CATATAN'];
const barisPO = b => b.map(x => [x.nomor, 'D:' + String(x.tgl).slice(0, 10), x.suplier, x.total, x.oleh, jam(x.waktu), x.status, x.putusOleh || '', jam(x.putusWaktu), x.catatan || '']);
async function unduhPO(t, daftar) {
  t.disabled = true;
  try {
    const b = daftar(), rinci = po.rinci && po.rinci.d === po.daftar ? po.rinci.r : await (d => api('rincianPO').then(r => (po.rinci = {d: d, r: r}, r)))(po.daftar), ada = new Set(b.map(x => T(x.nomor))), kel = (j, f) => { const o = {}; b.forEach(x => { const k = o[f(x)] = o[f(x)] || [0, 0]; k[0]++; k[1] += x.total; }); return {nama: 'Per ' + j.toLowerCase(), judul: [j, 'JUMLAH PO', 'GRAND TOTAL'], baris: [...Object.keys(o).sort((a, z) => o[z][1] - o[a][1]).map(k => [k, ...o[k]]), ['TOTAL', b.length, b.reduce((a, x) => a + x.total, 0)]]}; };
    excel('Purchase Order', [kel('STATUS', x => x.status), kel('SUPPLIER', x => x.suplier), {nama: 'Daftar PO', judul: JPO, baris: barisPO(b)}, {nama: 'Rincian item', judul: rinci.judul, baris: rinci.baris.filter(x => ada.has(T(x[0])))}]);
  } catch (e) { toast(e.message); }
  t.disabled = false;
}
/* Resume pembelian per bulan: satu-satunya tempat biaya dan jasa ikut dihitung. */
function gResumePO() {
  const el = $('#por'), R = po.awal && po.awal.resume; if (!el || !R) return;
  const kini = HARI.slice(0, 7), semua = Object.keys(R.bulan).sort(), m = po.bulan = po.bulan || kini, x = R.bulan[m] || [0, 0, 0, 0], j = R.jasa.filter(y => y.t.slice(0, 7) === m).reverse(), awal = semua[0] || kini, akhir = semua[semua.length - 1] > kini ? semua[semua.length - 1] : kini;
  el.hidden = false;
  el.innerHTML = `<div class="baris"><b>Resume Purchase Order</b><div class="atas2"><button class="btn alt kecil" data-g="-1" aria-label="Bulan sebelumnya" ${m <= awal ? 'disabled' : ''}>‹</button><b>${namaBulan(m)}</b><button class="btn alt kecil" data-g="1" aria-label="Bulan berikutnya" ${m >= akhir ? 'disabled' : ''}>›</button><button class="btn kecil" id="prx">Unduh Excel</button></div></div>
  <div class="kpis rpo">${[['Barang', x[0], x[1]], ['Biaya dan jasa', x[2], x[3]], ['Total', x[0] + x[2], x[1] + x[3]]].map(y => `<div class="kpi"><span>${y[0]}</span><strong>${rp(y[2])}</strong><small>${num(y[1])} item</small></div>`).join('')}</div><div class="detail"></div>`;
  tabel($('.detail', el), R.judul, j, {nama: 'Biaya dan jasa'});
  el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { po.bulan = geserBulan(m, +b.dataset.g); gResumePO(); });
  $('#prx').onclick = () => excel('Resume Purchase Order', [{nama: 'Per bulan', judul: ['BULAN', 'TOTAL BARANG', 'TOTAL BIAYA DAN JASA', 'TOTAL'], baris: semua.map(k => [namaBulan(k), R.bulan[k][1], R.bulan[k][3], R.bulan[k][1] + R.bulan[k][3]])}, {nama: 'Biaya dan jasa', judul: [D ? D.budget.judulKategori : 'KATEGORI', ...R.judul], baris: R.jasa.map(y => [y.k, ...y.s])}]);
}
function gDaftarPO() {
  const el = $('#pod'), S = [['SEMUA', 'Semua'], ['MENUNGGU', 'Belum diapprove'], ['DISETUJUI', 'Sudah diapprove'], ['DITOLAK', 'Ditolak']];
  if (!el || !po.daftar) return;
  if (!$('#pcr')) { el.innerHTML = '<div class="baris"><div class="seg"></div><div class="atas2"><input type="search" id="pcr" class="cr" placeholder="Cari nomor PO, supplier, atau nama" aria-label="Cari Purchase Order">' + tombolXl + '</div></div><div id="ptb2"></div>'; $('#uxl').onclick = e => unduhPO(e.target, () => po.daftar.filter(cocokPO(po.cari)).filter(x => po.saring === 'SEMUA' || x.status === po.saring)); $('#pcr').value = po.cari; $('#pcr').oninput = e => { po.cari = e.target.value; gDaftarPO(); }; }
  const c = po.daftar.filter(cocokPO(po.cari)), b = c.filter(x => po.saring === 'SEMUA' || x.status === po.saring);
  $('.seg', el).innerHTML = S.map(([k, n]) => `<button data-s="${k}" class="${k === po.saring ? 'on' : ''}">${n} ${c.filter(x => k === 'SEMUA' || x.status === k).length}</button>`).join('');
  $('#ptb2').innerHTML = tabelPO(b, 'Lihat', true);
  el.querySelectorAll('[data-arsip]').forEach(x => x.onclick = async () => { x.disabled = true; x.textContent = 'Menyimpan…';
    try { await arsip(x.dataset.arsip); toast('File tersimpan di Google Drive'); } catch (e) { toast(e.message); x.disabled = false; x.textContent = 'Simpan ke Drive'; } });
  el.querySelectorAll('[data-s]').forEach(x => x.onclick = () => { po.saring = x.dataset.s; gDaftarPO(); });
  el.querySelectorAll('[data-po]').forEach(x => x.onclick = async () => { x.disabled = true; x.textContent = 'Memuat…';
    try { po.lihat = await ambilPO(x.dataset.po); po.kabar = null; if (page === 'pembelian') { gLihatPO(); $('#pov').scrollIntoView(); } } catch (e) { toast(e.message); }
    x.disabled = false; x.textContent = 'Lihat'; });
}

/* ---- APPROVAL ---- */
const ap = {cari: '', lihat: null, kabar: null, tolak: false};
async function halamanApproval() {
  kerangka('approval', tombolXl);
  try { await Promise.all([po.awal || api('awalPO').then(x => pasang('po', x)), po.daftar || muatDaftar()]); } catch (e) { if (page === 'approval') $('.card').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  if (page !== 'approval') return;
  $('.card').outerHTML = '<input type="search" id="apc" class="cr lebar" placeholder="Cari nomor PO, supplier, atau nama" aria-label="Cari Purchase Order"><section class="card utuh" id="apl"></section><section class="card utuh" id="apv" hidden></section><section class="card utuh" id="aps"></section>';
  $('#uxl').onclick = e => unduhPO(e.target, () => po.daftar.filter(cocokPO(ap.cari)));
  $('#apc').value = ap.cari; $('#apc').oninput = e => { ap.cari = e.target.value; gApDaftar(); };
  gApproval();
}
function gApDaftar() {
  const jl = Object.fromEntries(pendingAN().filter(x => x.aksi === 'putusPO').map(x => [x.po, x.isi[1] ? 'DISETUJUI' : 'DITOLAK'])), v = $('#apv'), c = po.daftar.map(x => jl[x.id] ? {...x, status: jl[x.id], putusOleh: saya.nama} : x).filter(cocokPO(ap.cari)), tunggu = c.filter(x => x.status === 'MENUNGGU'), sudah = c.filter(x => x.status !== 'MENUNGGU');
  $('#apl').innerHTML = `<div class="baris"><b>Menunggu approval: ${tunggu.length}</b></div>${tunggu.length ? tabelPO(tunggu, 'Lihat PO') : `<p class="empty">${T(ap.cari) ? 'Tidak ditemukan' : 'Tidak ada Purchase Order yang menunggu'}</p>`}`;
  $('#aps').innerHTML = `<div class="baris"><b>Sudah diputuskan: ${sudah.length}</b></div>${tabelPO(sudah, 'Lihat PO')}`;
  $('#main').querySelectorAll('[data-po]').forEach(x => x.onclick = async () => { x.disabled = true; x.textContent = 'Memuat…';
    try { ap.lihat = await ambilPO(x.dataset.po); ap.kabar = null; ap.tolak = false; if (page === 'approval') { gApproval(); v.scrollIntoView(); } } catch (e) { toast(e.message); x.disabled = false; x.textContent = 'Lihat PO'; } });
}
function gApproval() {
  const v = $('#apv'), p = ap.lihat;
  gApDaftar();
  v.hidden = !p;
  if (p) {
    v.innerHTML = `<div class="baris"><div><b>${esc(p.nomor)}</b> ${lencana(p.status)}</div><button class="btn alt kecil" id="tut">Tutup</button></div>${htmlKabar(ap.kabar, 'Belum ada penerima notifikasi WA.')}<div class="pow">${formatPO(p)}</div><div class="lam"></div>
    ${p.status === 'MENUNGGU' && boleh('approval') ? `<div class="putus">${ap.tolak ? '<label class="f" style="flex:1">Alasan ditolak<input id="als"></label><button class="btn mrh" id="tlk2">Kirim penolakan</button><button class="btn alt" id="btl">Batal</button>' : '<button class="btn hj" id="stj">Setujui</button><button class="btn alt" id="tlk">Tolak</button>'}</div><p class="err" role="alert"></p>` : ''}`;
    pasPO(); tampilLampiran($('.lam', v), p);
    const putus = (b, ok, c) => { const siapa = saya, pt = usaha;
      antrikan('putusPO', [p.id, ok, c, p.sidik], (ok ? 'Setujui ' : 'Tolak ') + p.nomor, {mem: 1, tambah: {po: p.id, gagal: () => { delete po.isi[p.id]; if (page === 'approval') gApproval(); }, beres: r => {
        if (saya !== siapa || usaha !== pt) return;
        if (r) { pakaiDaftar(r.daftar); po.isi[r.po.id] = r.po; if (page === 'approval' && ap.lihat && ap.lihat.id === p.id) { ap.lihat = r.po; ap.kabar = r.kabar; } if (r.masalah || r.kabar && r.kabar.gagal && r.kabar.gagal.length) toast(r.masalah || 'WA belum terkirim ke semua penerima'); } else muatDaftar().catch(() => {});
        if (ok) { perbarui('po'); arsip(p.id).catch(e => toast('PO disetujui, tetapi file belum tersimpan di Google Drive: ' + e.message)); }
        if (page === 'approval') gApproval();
      }}});
      ap.tolak = false; ap.kabar = null; ap.lihat = {...p, status: ok ? 'DISETUJUI' : 'DITOLAK', putusOleh: saya.nama, catatan: c, ...(ok ? {} : {})}; if (ok) konfeti(); toast('Purchase Order ' + p.nomor + (ok ? ' disetujui' : ' ditolak')); gApproval(); };
    $('#tut').onclick = () => { ap.lihat = null; gApproval(); };
    if ($('#stj')) { $('#stj').onclick = e => putus(e.target, true, ''); $('#tlk').onclick = () => { ap.tolak = true; gApproval(); $('#als').focus(); }; }
    if ($('#tlk2')) { $('#btl').onclick = () => { ap.tolak = false; gApproval(); }; $('#tlk2').onclick = e => { const a = $('#als').value.trim(); if (!a) { $('#als').classList.add('bad'); $('.err', v).textContent = 'Alasan wajib diisi'; return; } putus(e.target, false, a); }; }
  }
}

/* ---- Antrean simpan ----
 * Finish langsung selesai di layar. Isiannya disimpan di perangkat dulu, lalu dikirim satu per satu di belakang layar,
 * diulang sendiri bila internet terputus, dan diberi nomor supaya kiriman yang diulang tidak tersimpan dua kali. */
const AN = {mem: [], jalan: false, kini: '', coba: 0, t: 0, buka: false, usai: 0};
const simpanAN = l => { try { localStorage.setItem('antrean', JSON.stringify(l)); return true; } catch (e) { return false; } };
const semuaAN = () => { let l = []; try { l = JSON.parse(localStorage.getItem('antrean')) || []; } catch (e) {} return l; };
const punyaAN = () => saya ? [...semuaAN(), ...AN.mem].filter(x => x.n === T(saya.nama)).sort((a, z) => a.w - z.w) : [];
const daftarAN = () => punyaAN().filter(x => !x.ok);
/* Kiriman yang sudah tersimpan tetap ditampilkan dari perangkat sampai data server yang dihitung sesudahnya datang, supaya isiannya tidak sempat hilang dari layar. */
function lunasAN(k, hit) { punyaAN().filter(x => x.ok && (Date.now() - x.w > 6e5 || PENGARUH[k] && x.u === usaha && PENGARUH[k].includes(x.aksi) && hit >= x.ok)).forEach(x => hapusAN(x.id)); }
const pendingAN = () => daftarAN().filter(x => !x.er);
function ubahAN(id, isi) { const l = semuaAN(), x = l.find(y => y.id === id), m = AN.mem.find(y => y.id === id); if (x) { Object.assign(x, isi); simpanAN(l); } if (m) Object.assign(m, isi); }
function hapusAN(id) { const l = semuaAN(); if (l.some(y => y.id === id)) simpanAN(l.filter(y => y.id !== id)); AN.mem = AN.mem.filter(y => y.id !== id); }
/* opsi.mem: isian besar (lampiran PO) hanya di memori. opsi.gabung: digabung dengan antrean sejenis yang belum dikirim. */
function antrikan(aksi, isi, label, opsi) {
  opsi = opsi || {};
  if (opsi.gabung) { const l = semuaAN(), x = l.find(y => y.aksi === aksi && y.u === usaha && y.n === T(saya.nama) && !y.er && !y.ok && y.id !== AN.kini); if (x) { Object.assign(x.isi[0], isi[0]); x.label = label; if (simpanAN(l)) { terapkan(x); jalanAN(); return x; } } }
  const x = {id: 'a' + Date.now().toString(36) + '-' + seriBaru() + seriBaru(), n: T(saya.nama), u: usaha, aksi: aksi, isi: isi, label: label, w: Date.now()};
  if (opsi.mem || !simpanAN([...semuaAN(), x])) AN.mem.push(Object.assign(x, opsi.tambah));
  terapkan(x); jalanAN(); return x;
}
/* Data di layar langsung mengikuti isian yang belum sampai ke server. */
function terapkan(x) {
  if (x.u !== usaha || x.er) return;
  const saat = new Date(x.w + GESER_JAM + 7 * 36e5).toISOString().slice(0, 19).replace('T', ' ');
  if (B && x.aksi === 'simpanKeluar') x.isi[0].forEach(y => { const i = itemB(y.kode); if (!i) return; i[5] = bulat(i[5] - y.qty); B.keluar.push([x.id + i[0], i[0], y.qty, y.qty, saat, saya.nama, 0]); });
  if (B && x.aksi === 'simpanForm' && x.isi[0] === 'pemakaian') { const d = x.isi[1], y = B.keluar.find(z => z[0] === x.isi[2]), i = itemB(d.BC); if (y) y[3] = bulat(y[3] - d.BG); else if (i && !x.isi[2]) i[5] = bulat(i[5] - d.BG); }
  if (B && x.aksi === 'simpanOpname') Object.keys(x.isi[0]).forEach(k => {
    const v = x.isi[0][k], i = itemB(k), r = B.riwayat.find(y => T(y[0]) === T(k) && y[1].slice(0, 10) === saat.slice(0, 10)); if (!i) return;
    if (v[0] === null) { B.riwayat = B.riwayat.filter(y => y !== r); return; }
    const lama = r && r[11] ? r[11].split(' ') : [], label = [...new Set([...lama, ...(v[2] || [])])], n = utuhB(k) && v[2] ? bulat((r ? r[2] : 0) + label.length - lama.length) : v[0];
    const b = [i[0], saat, n, i[5], bulat(n - i[5]), [...new Set([...(r ? r[5].split(', ') : []), saya.nama])].join(', '), i[1], i[2], i[3], i[4], saya.gudang || (r ? r[10] : ''), label.join(' ')];
    if (r) B.riwayat[B.riwayat.indexOf(r)] = b; else B.riwayat.push(b);
  });
  if (KM && x.aksi === 'simpanHarian') { const [t, nilai, ket] = x.isi; Object.keys(nilai).forEach(u => { KM.data = KM.data.filter(y => !(y[0] === t && T(y[1]) === T(u))); KM.data.push(ket && ket[u] ? [t, u, nilai[u], ket[u]] : [t, u, nilai[u]]); }); KM.data.sort((a, z) => a[0] < z[0] ? -1 : a[0] > z[0] ? 1 : 0); }
  if (KM && x.aksi === 'simpanRencana') { const o = KM.rencana.isi[x.isi[0]] = KM.rencana.isi[x.isi[0]] || {}; Object.keys(x.isi[1]).forEach(u => { const r = x.isi[1][u]; o[T(u)] = [r.hari, r.total]; }); }
}
const PENGARUH = {barang: ['simpanKeluar', 'simpanForm', 'simpanOpname', 'ubahOpname'], harian: ['simpanHarian', 'simpanRencana']};
const denganAN = (d, k) => { const l = punyaAN().filter(x => !x.er && x.u === usaha && PENGARUH[k].includes(x.aksi)); if (!d || !l.length) return d; const c = structuredClone(d); if (k === 'barang') B = c; else KM = c; l.forEach(terapkan); return c; };
/* Jawaban langsung server sudah memuat semua kiriman sebelumnya. */
const pasangHasil = (k, d) => { lunasAN(k, Infinity); pasang(k, d); };
/* Kembalikan data layar ke isi server, ditambah antrean yang masih berjalan. */
function pulihkan(k) { try { const x = JSON.parse(localStorage.getItem(kunciLokal(k))); if (x && x.d) isiMenu[k](x.d); } catch (e) {} gambarLagi(k); }
function gambarLagi(k) {
  if (k === 'barang' && B) { if (page === 'keluar') { if (!kl.sibuk && !$('#klf :focus')) gKeluar(); if (!$('#kld .uq')) gDaftarKeluar(); } if (page === 'opname' && !op.sibuk && op.tab !== 'label' && !$('#opn .uq') && !$('#opn input:focus')) gOpname(); if (page === 'pemakaian' && $('#pks')) gPilihKeluar($('.card form')); }
  if (k === 'harian' && KM) { if (page === 'harian' && !Object.keys(hr.isi).length && !$('#hin :focus')) gHarian(); if (page === 'dash' && D) gRen(); }
}
const TUNDA = /^Tidak tersambung|Coba lagi|sibuk|timed out|time.?out|Service|Exception|We.?re sorry|kesalahan server|too many/i;
async function jalanAN() {
  if (AN.jalan || !saya) return;
  AN.jalan = true; clearTimeout(AN.t); AN.t = 0;
  try {
    for (;;) {
      const x = pendingAN()[0]; if (!x) break;
      const t = saya.token; let h = null, er = '';
      AN.kini = x.id; gAN();
      try { h = await panggilServer('panggil', t, 'kirim', [x.id, x.aksi, x.isi], x.u); }
      catch (e) { er = e.message || 'Tidak tersambung'; }
      AN.kini = '';
      if (!saya || T(saya.nama) !== x.n) break;
      if (er === 'MASUK') { if (saya.token === t) keluar('Silakan masuk lagi. Isian yang belum terkirim tetap tersimpan.'); break; }
      if (h && h.antre) { AN.coba = 0; AN.antri = (AN.antri || 0) + 1; await jedaMs(Math.min(3600, 700 + 700 * AN.antri) * (.8 + Math.random() * .5)); continue; }      // sedang ditulis bersama kiriman orang lain
      if (er && TUNDA.test(er) && !/sudah dipakai/.test(er)) { AN.coba++; AN.t = setTimeout(jalanAN, Math.min(6e4, 1500 * 1.6 ** Math.min(8, AN.coba - 1) * (.6 + Math.random() * .8))); break; }
      AN.antri = 0;
      AN.coba = 0;
      if (er) { ubahAN(x.id, {er: er}); Object.keys(PENGARUH).forEach(k => PENGARUH[k].includes(x.aksi) && x.u === usaha && pulihkan(k)); if (x.gagal) x.gagal(er); toast('Gagal disimpan: ' + er); continue; }
      if (Object.keys(PENGARUH).some(k => PENGARUH[k].includes(x.aksi)) && !(x.aksi === 'simpanForm' && x.isi[0] !== 'pemakaian')) ubahAN(x.id, {ok: h.w || Date.now() + GESER_JAM}); else hapusAN(x.id);
      AN.usai = Date.now(); beresAN(x, h);
    }
  } finally { AN.jalan = false; gAN(); }
}
function beresAN(x, h) {
  const r = h.hasil;
  if (x.beres) x.beres(r);
  if (x.u !== usaha) return;
  if (r && r.tetap && r.tetap.length) toast('ACTUAL HM ' + r.tetap.join(', ') + ' tidak diubah karena angka di sheet lebih besar.');
  if (r && r.unit) pasangHasil('harian', r);
  if (r && x.aksi === 'simpanForm' && r.dikenal === false) toast('Nama ini belum ada di sheet NAMA AKUN, jadi KODE AKUN belum terisi.');
  if (!pendingAN().length) denyutSegera(250);
}
/* Penanda kecil: berapa yang sedang dikirim, menunggu internet, atau gagal. */
function gAN() {
  let e = $('#anr'); const l = daftarAN(), g = l.filter(x => x.er), t = l.length - g.length;
  if (!saya || !l.length && Date.now() - AN.usai > 2500) { if (e) e.remove(); AN.buka = false; return; }
  if (!e) { e = document.createElement('div'); e.id = 'anr'; e.className = 'noprint'; document.body.append(e); }
  const tunggu = AN.t && !AN.jalan;
  e.innerHTML = `${AN.buka && l.length ? `<div class="anp">${l.map(x => `<div class="${x.er ? 'gg' : ''}"><b>${esc(x.label)}</b><small>${esc(x.er || (x.id === AN.kini ? 'Sedang disimpan' : tunggu ? 'Menunggu sambungan' : 'Menunggu giliran'))}</small>${x.er ? `<p><button class="btn kecil" data-au="${x.id}">Coba lagi</button> <button class="btn alt kecil" data-ap="${x.id}">Perbaiki</button> <button class="btn alt kecil" data-ah="${x.id}">Hapus</button></p>` : ''}</div>`).join('')}</div>` : ''}<button type="button" class="anb ${g.length ? 'r' : t ? '' : 'g'}" aria-expanded="${AN.buka}" role="status">${g.length ? num(g.length) + ' gagal disimpan' : t ? (tunggu ? num(t) + ' menunggu sambungan' : 'Menyimpan ' + num(t)) : '✓ Tersimpan'}</button>`;
  $('.anb', e).onclick = () => { AN.buka = !AN.buka; if (tunggu) jalanAN(); gAN(); };
  e.querySelectorAll('[data-au]').forEach(b => b.onclick = () => { const x = l.find(y => y.id === b.dataset.au); delete x.er; ubahAN(x.id, {er: ''}); terapkan(x); jalanAN(); gAN(); });
  e.querySelectorAll('[data-ah]').forEach(b => b.onclick = () => { if (!b.dataset.y) { b.dataset.y = 1; b.textContent = 'Klik lagi'; return; } hapusAN(b.dataset.ah); gAN(); });
  e.querySelectorAll('[data-ap]').forEach(b => b.onclick = () => perbaikiAN(l.find(y => y.id === b.dataset.ap)));
  if (!l.length) { clearTimeout(gAN.t); gAN.t = setTimeout(gAN, 2600); }
}
/* Isian yang ditolak dikembalikan ke menunya untuk diperbaiki. */
let isiUlang = null;
function perbaikiAN(x) {
  if (x.u !== usaha) gantiUsaha(x.u);
  hapusAN(x.id); AN.buka = false;
  if (x.aksi === 'simpanForm') { const id = x.isi[0] === 'pemakaian' ? 'pemakaian' : 'beli'; isiUlang = {id: id, d: x.isi[1]}; buka(id); }
  else if (x.aksi === 'simpanKeluar') { x.isi[0].forEach(y => { kl.isi[y.kode] = {n: num(y.qty), s: []}; }); buka('keluar'); }
  else if (x.aksi === 'simpanHarian') { Object.assign(hr, {mode: 'harian', tgl: x.isi[0], isi: Object.fromEntries(Object.entries(x.isi[1]).map(([u, n]) => [u, num(n)])), ket: x.isi[2] || {}}); buka('harian'); }
  else if (x.aksi === 'simpanRencana') { hr.mode = 'rencana'; hr.periode = x.isi[0]; buka('harian'); }
  else if (x.aksi === 'ajukanPO') { po.f = x.f; po.lihat = null; buka('pembelian'); }
  else if (x.aksi === 'putusPO') buka('approval'); else buka('opname');
  gAN();
}
addEventListener('online', () => { AN.coba = 0; jalanAN(); });
addEventListener('beforeunload', e => { if (AN.mem.some(x => !x.er)) e.preventDefault(); });

/* ---- Barcode: label berisi KODE PAKAI dan nomor label sendiri, jadi label yang terfoto dua kali tetap dihitung satu ---- */
let B = null, qrBaca = null, qrBuat = null;      // B: {item, keluar, riwayat}
const POLA_QR = /^([A-Z0-9][A-Z0-9 .\-]{3,45})\/([0-9A-Z]{5})$/;
const SATUAN_UTUH = /^(PCS|PC|SET|UNIT|BUAH|BH|BTL|PAIL|DRUM|GALON|TABUNG|ROLL|LBR|LMBR|LEMBAR)$/;      // satu label = satu barang
const itemB = k => { if (!B) return null; if (itemB.b !== B) { itemB.b = B; itemB.o = new Map(B.item.map(x => [T(x[0]), x])); } return itemB.o.get(T(k)) || null; };
async function muatBarang(paksa) { if (!B || paksa) pasang('barang', await api('getBarang', !!paksa)); }
const muatSkrip = (src, sri, salah) => new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'https://cdn.jsdelivr.net/npm/' + src; e.integrity = sri; e.crossOrigin = 'anonymous'; e.onload = ok; e.onerror = () => { e.remove(); no(new Error(salah)); }; document.head.append(e); });
const siapkanBaca = () => qrBaca = qrBaca || muatSkrip('jsqr@1.4.0/dist/jsQR.js', 'sha384-b5Ya4Bq3qCyz39m2ISh+4DxjAIljdeFwK/BsXLuj9gugaNwAcj/ia15fxNZL9Nlx', 'Pembaca barcode tidak bisa dimuat. Periksa internet.').catch(e => { qrBaca = null; throw e; });
const siapkanBuat = () => qrBuat = qrBuat || muatSkrip('qrcode-generator@2.0.4/dist/qrcode.js', 'sha384-e9EFD6BGC90bkW9aDV5xbbBfzwN7G8YImHao2lfLVKV/hPB0E0go+H3I64h7oHtA', 'Pembuat barcode tidak bisa dimuat. Periksa internet.').catch(e => { qrBuat = null; throw e; });
/* Cari semua barcode di satu foto, langsung di perangkat pengguna: foto tidak dikirim ke server. */
async function cariQR(file) {
  await siapkanBaca();
  const im = await createImageBitmap(file, {imageOrientation: 'from-image'}).catch(() => { throw new Error('Foto tidak bisa dibuka'); }), ada = new Set(), asing = new Set();
  const catat = t => { t = T(t); POLA_QR.test(t) ? ada.add(t) : asing.add(t); };
  if ('BarcodeDetector' in window) { try { cariQR.d = cariQR.d || new BarcodeDetector({formats: ['qr_code']}); (await cariQR.d.detect(im)).forEach(x => x.rawValue && catat(x.rawValue)); } catch (e) {} }
  const pindai = (x, y, w, h, maks) => {
    const s = Math.min(maks / Math.max(w, h), 2), c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
    const k = c.getContext('2d', {willReadFrequently: true}); k.drawImage(im, x, y, w, h, 0, 0, c.width, c.height);
    for (let i = 0; i < 25; i++) {
      const g = k.getImageData(0, 0, c.width, c.height), q = jsQR(g.data, c.width, c.height, {inversionAttempts: 'dontInvert'}); if (!q) break;
      if (q.data) catat(q.data);
      const l = q.location, p = [l.topLeftCorner, l.topRightCorner, l.bottomRightCorner, l.bottomLeftCorner]; k.fillStyle = '#fff'; k.beginPath(); p.forEach((t, n) => n ? k.lineTo(t.x, t.y) : k.moveTo(t.x, t.y)); k.closePath(); k.fill(); k.lineWidth = 6; k.strokeStyle = '#fff'; k.stroke();
    }
  };
  const W = im.width, H2 = im.height, jeda = () => new Promise(r => setTimeout(r));
  for (const m of [1100, 1800, 650]) { const n = ada.size; pindai(0, 0, W, H2, m); await jeda(); if (ada.size && m > 1100 && ada.size === n) break; }
  if (ada.size !== 1) for (const [a, b] of [[0, 0], [.4, 0], [0, .4], [.4, .4], [.2, .2]]) { pindai(W * a, H2 * b, W * .6, H2 * .6, 1200); await jeda(); }      // beberapa label kecil dalam satu foto
  im.close(); const h = [...ada]; h.asing = [...asing]; return h;
}
const gambarKecil = f => new Promise(ok => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { const s = Math.min(1, 480 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * s; c.height = i.height * s; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .7)); }; i.onerror = () => { URL.revokeObjectURL(u); ok(''); }; i.src = u; });
/* Baca banyak foto. Hasil: kode -> nomor label, dan foto yang tidak terbaca. */
async function bacaKode(file, kabar) {
  const pt = usaha, siapa = saya, o = {kode: {}, gagal: [], label: 0};
  await muatBarang();
  for (let i = 0; i < file.length; i++) {
    kabar(`Membaca foto ${i + 1} dari ${file.length}…`);
    let k = []; try { k = await cariQR(file[i]); } catch (e) { if (/dimuat/.test(e.message)) throw e; }
    if (saya !== siapa || usaha !== pt) return null;
    const asing = [];
    k.forEach(t => { const m = POLA_QR.exec(t), x = itemB(m[1]); if (!x) return asing.push(m[1]); const s = o.kode[x[0]] = o.kode[x[0]] || []; if (!s.includes(m[2])) { s.push(m[2]); o.label++; } });
    if (!k.length || asing.length) o.gagal.push({nama: file[i].name, g: await gambarKecil(file[i]), kode: [...new Set(asing)].join(', ')});
    if (saya !== siapa || usaha !== pt) return null;
  }
  return o;
}
/* Beberapa barang beda kode bisa punya nama sama, jadi pilihan selalu memuat kode pakainya. */
const daftarItem = () => `<datalist id="lop">${B.item.filter(x => x[5] > 0).map(x => `<option value="${esc(x[0])}">${esc(x[1] + (x[2] ? ' | ' + x[2] : '') + ' | stok ' + num(x[5]))}</option>`).join('')}</datalist>`;
const cariItem = v => { const k = T(v).replace(/\/[0-9A-Z]{5}$/, ''); if (!k) return null; const a = itemB(k); if (a) return a; const l = B.item.filter(x => x[5] > 0 && (T(x[1]) === k || x[2] && T(x[2]) === k)); return l.length === 1 ? l[0] : null; };
const satuKode = x => [['Nama Spareparts', x[1]], ['Part Number', x[2] || '-'], ['Ukuran', x[3] || '-'], ['Aset', USAHA[usaha].kode], ['Kode Pakai', x[0]]];
const gagalHtml = l => l.length ? `<div class="kotak"><h4>Foto yang tidak terbaca</h4><div class="ogl">${l.map((x, i) => `<div>${x.g ? `<img alt="${esc(x.nama)}" src="${esc(x.g)}">` : `<small>${esc(x.nama)}</small>`}${x.kode ? `<small>Kode tidak ada di data ${USAHA[usaha].kode}: ${esc(x.kode)}</small>` : ''}<input list="lop" placeholder="Ketik kode pakai atau nama" data-og="${i}" aria-label="Barang di ${esc(x.nama)}"><button type="button" class="btn alt kecil" data-ob="${i}">Abaikan</button></div>`).join('')}</div></div>` : '';
function pasangGagal(el, l, tambah, gambarUlang) {
  el.querySelectorAll('[data-og]').forEach(i => i.onchange = () => { const x = cariItem(i.value); if (!x) { i.classList.add('bad'); return; } l.splice(+i.dataset.og, 1); tambah(x[0]); gambarUlang(); });
  el.querySelectorAll('[data-ob]').forEach(b => b.onclick = () => { l.splice(+b.dataset.ob, 1); gambarUlang(); });
}
/* Akun yang sedang memakai scanner ini. */
const tandaScan = () => saya.scan || saya.gudang ? `<p class="ssc">${saya.gudang ? `<span class="lc z">${esc(saya.gudang)}</span> ` : ''}${saya.scan ? `<span class="lc g">${esc(saya.scan)}</span>` : ''}</p>` : '';
const pilihFoto = (id, sibuk) => `<label class="btn tbh unggahb" ${sibuk ? 'hidden' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.6-2.5h6.8L17 8h3v11H4zM12 16.5a3.2 3.2 0 100-6.4 3.2 3.2 0 000 6.4"/></svg><span>Upload foto barcode</span><input type="file" id="${id}" accept="image/*" multiple aria-label="Upload foto barcode"></label>`;
async function siapBarang(id, alat) {
  kerangka(id, alat);
  try { await muatBarang(); } catch (e) { if (page === id) $('.card').innerHTML = `<p class="err">${esc(e.message)}</p>`; return false; }
  return page === id;
}

/* ---- Alat scan ----
 * Scanner bekerja seperti keyboard: mengetik isi barcode sangat cepat lalu Enter. Ketikannya ditangkap di halaman mana pun,
 * jadi tidak perlu klik kotak dulu dan tidak pernah tercampur dengan isian lain. */
const SC = {b: '', w: 0, el: null, v: '', t: 0, kam: null};
const TUJU = {keluar: 'BARANG KELUAR', opname: 'STOCK OPNAME', pemakaian: 'PEMAKAIAN'};
const tujuScan = () => TUJU[page] && tampilMenu(page) ? page : [saya.tuju || 'keluar', 'keluar', 'opname', 'pemakaian'].find(tampilMenu) || '';
function bunyi(ok) {
  try { const a = bunyi.a = bunyi.a || new (window.AudioContext || webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.frequency.value = ok ? 1250 : 260; o.type = ok ? 'sine' : 'square'; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + (ok ? .12 : .35)); o.connect(g).connect(a.destination); o.start(t); o.stop(t + (ok ? .13 : .36)); } catch (e) {}
  if (navigator.vibrate) navigator.vibrate(ok ? 40 : [80, 60, 80]);
}
document.addEventListener('keydown', e => {
  if (!saya && !$('.login') || e.ctrlKey && e.key !== 'j' || e.altKey || e.metaKey || e.isComposing) return;
  const kini = e.timeStamp || performance.now(), jeda = kini - SC.w, akhir = e.key === 'Enter' || e.key === 'Tab' || e.ctrlKey;
  if (akhir) { const t = T(SC.b); if (jeda < 300 && POLA_QR.test(t)) { e.preventDefault(); e.stopImmediatePropagation(); tangkap(t); } SC.b = ''; return; }
  if (e.key.length !== 1) return;
  if (jeda > 100 || !SC.b) { SC.b = ''; SC.el = e.target; SC.v = 'value' in e.target ? e.target.value : null; }
  SC.b += e.key; SC.w = kini; clearTimeout(SC.t);
  if (POLA_QR.test(T(SC.b)) && SC.b.length > 9) SC.t = setTimeout(() => { const t = T(SC.b); SC.b = ''; if (POLA_QR.test(t)) tangkap(t); }, 130);      // scanner tanpa Enter
}, true);
function tangkap(t) {
  clearTimeout(SC.t); const i = SC.el; SC.b = '';
  if (i && i.isConnected && SC.v !== null && i.value !== SC.v) { i.value = SC.v; i.dispatchEvent(new Event('input', {bubbles: true})); }
  if (saya) hasilScan(t); else tahanScan(t);
}
/* Scan di halaman masuk ditahan di perangkat ini untuk akun yang terakhir masuk, lalu dimasukkan saat akun itu masuk lagi. */
const bacaTahan = () => { try { const l = JSON.parse(localStorage.getItem('scan_tahan')); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
const akunScan = () => { try { const a = JSON.parse(localStorage.getItem('scan_akun')); return a && a.n && TUJU[a.ke] ? a : null; } catch (e) { return null; } };
function catatAkunScan() { const ke = [saya.tuju || 'keluar', 'keluar', 'opname', 'pemakaian'].find(tampilMenu); try { if (ke) localStorage.setItem('scan_akun', JSON.stringify({n: T(saya.nama), d: saya.nama, u: usaha, ke: ke})); else localStorage.removeItem('scan_akun'); } catch (e) {} }
function gTahan() {
  const f = $('.login'), a = akunScan(); if (!f) return; let p = $('#tahan'); const n = a ? bacaTahan().filter(x => x.n === a.n).length : 0;
  if (!n) { if (p) p.remove(); return; }
  if (!p) { p = document.createElement('p'); p.id = 'tahan'; p.setAttribute('role', 'status'); f.prepend(p); }
  p.textContent = `${num(n)} hasil scan menunggu ${a.d} masuk`;
}
function tahanScan(t) {
  const a = akunScan(), l = bacaTahan(), kata = (ok, s) => { bunyi(ok); toast(s); };
  if (!a || a.ke === 'pemakaian') return kata(false, 'Masuk dulu sebelum scan');
  if (l.some(x => x.n === a.n && x.u === a.u && x.k === t)) return kata(false, 'Label ini sudah discan');
  if (l.length >= 1000) return kata(false, 'Masuk dulu, hasil scan yang menunggu sudah penuh');
  try { localStorage.setItem('scan_tahan', JSON.stringify([...l, {n: a.n, u: a.u, ke: a.ke, k: t}])); } catch (e) { return kata(false, 'Hasil scan tidak bisa disimpan di perangkat ini. Masuk dulu.'); }
  gTahan(); kata(true, `Tersimpan untuk ${a.d}`);
}
function lepasScan() {
  if (!saya || !B) return;
  const l = bacaTahan(), punya = l.filter(x => x.n === T(saya.nama) && x.u === usaha); if (!punya.length) return;
  try { localStorage.setItem('scan_tahan', JSON.stringify(l.filter(x => !punya.includes(x)))); } catch (e) { return; }
  const n = {keluar: 0, opname: 0}, asing = [];
  punya.forEach(x => {
    const m = POLA_QR.exec(x.k), i = m && itemB(m[1]); if (!i || !tampilMenu(x.ke)) { asing.push(m ? m[1] : x.k); return; }
    if (x.ke === 'keluar') { muatKl(); const y = kl.isi[i[0]]; if (y && y.s.includes(m[2])) return; tambahKl(i[0], [m[2]]); n.keluar++; }
    else { muatDraf(); if (tambahOp(i[0], [m[2]])) n.opname++; op.akhir = i[0]; simpanDraf(); simpanOpNanti(i[0]); }
  });
  const s = Object.keys(n).filter(k => n[k]).map(k => `${num(n[k])} hasil scan masuk ${k === 'keluar' ? 'draft ' : ''}${TUJU[k]}`); if (asing.length) s.push('Tidak bisa dimasukkan: ' + asing.join(', '));
  if (s.length) toast(s.join('. ')); gambarLagi('barang');
}
/* Hasil dari scanner, kamera, atau isian yang ditempel. Mengembalikan [diterima, kalimat]. */
async function hasilScan(t, dariKamera) {
  const siapa = saya, pt = usaha, balik = (ok, s) => { bunyi(ok); if (SC.kam) SC.kam.kabar(ok, s); else toast(s); return ok; };
  try { await muatBarang(); } catch (e) { return balik(false, e.message); }
  if (saya !== siapa || usaha !== pt) return false;
  const m = POLA_QR.exec(T(t)), x = m && itemB(m[1]), ke = tujuScan();
  if (!m) return balik(false, 'Barcode ini bukan dari web ini');
  if (!x) return balik(false, `${m[1]} tidak ada di data ${USAHA[usaha].kode}`);
  if (!ke) return balik(false, 'Akun ini belum punya menu untuk hasil scan');
  if (ke === 'keluar') {
    const y = kl.isi[x[0]]; if (y && y.s.includes(m[2])) return balik(false, `${x[1]}: label ini sudah discan`);
    tambahKl(x[0], [m[2]]); if (page === 'keluar') gKeluar();
    return balik(true, `${x[1]}, QTY ${kl.isi[x[0]].n}${page === 'keluar' ? '' : '. Masuk draft BARANG KELUAR'}`);
  }
  if (ke === 'opname') {
    muatDraf(); const n = tambahOp(x[0], [m[2]]); op.akhir = x[0]; simpanDraf();
    if (n && (utuhB(x[0]) || op.isi[x[0]].n !== null)) simpanOpNanti(x[0]);
    if (page === 'opname') { if (op.tab !== 'hitung') op.tab = 'hitung'; gOpname(); }
    if (!n) return balik(false, `${x[1]}: label ini sudah discan hari ini`);
    if (!utuhB(x[0]) && !SC.kam && page === 'opname') { const i = $(`tr[data-id="${CSS.escape(x[0])}"] input`); if (i) i.focus(); }
    return balik(true, utuhB(x[0]) ? `${x[1]}: ${num(fisikOp(x[0]))} dari ${num(x[5])}` : `${x[1]}: isi jumlah ${x[4]}-nya`);
  }
  if (page !== 'pemakaian') { SC.isi = x[0]; buka('pemakaian'); } else if ($('#pks')) isiKodePakai(x[0]);
  if (SC.kam) tutupKamera();
  return balik(true, x[1]);
}
function isiKodePakai(k) { const f = $('.card form'); if (!f || !f.elements.BC) return; f.elements.BC.value = k; f.elements.BC.classList.remove('bad'); pk.pilih = null; gPilihKeluar(f, true); }
/* Kamera: barcode dibaca terus-menerus, jadi beberapa barang bisa discan berurutan. */
async function bukaKamera() {
  if (SC.kam) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return toast('Kamera tidak bisa dibuka di perangkat ini. Pakai alat scan.');
  const w = document.createElement('div'), k = SC.kam = {ada: new Map(), n: 0, kabar: (ok, s) => { const p = $('p', w); p.textContent = s; p.className = ok ? 'ok' : 'er'; w.classList.remove('kena', 'salah'); void w.offsetWidth; w.classList.add(ok ? 'kena' : 'salah'); if (ok) $('b', w).textContent = num(++k.n) + ' discan'; }};
  w.id = 'kam'; w.innerHTML = `<div class="kmj"><b>${TUJU[tujuScan()] || 'SCAN'}</b><button type="button" class="btn alt kecil" id="kml" hidden>Senter</button><button type="button" class="btn alt kecil" id="kmt">Selesai</button></div><div class="kmv"><video playsinline muted></video><i></i></div><p role="status">Membuka kamera…</p>`;
  document.body.append(w); $('#kmt').onclick = tutupKamera;
  try {
    await siapkanBaca().catch(e => { if (!('BarcodeDetector' in window)) throw e; });
    k.s = await navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: {ideal: 'environment'}, width: {ideal: 1280}, height: {ideal: 720}}});
    if (SC.kam !== k) return k.s.getTracks().forEach(x => x.stop());
    const v = $('video', w); v.srcObject = k.s; await v.play(); $('p', w).textContent = 'Arahkan ke barcode';
    const tr = k.s.getVideoTracks()[0]; if (tr.getCapabilities && tr.getCapabilities().torch) { $('#kml').hidden = false; $('#kml').onclick = () => tr.applyConstraints({advanced: [{torch: k.l = !k.l}]}).catch(() => {}); }
    let d = null; if ('BarcodeDetector' in window) try { d = new BarcodeDetector({formats: ['qr_code']}); } catch (e) {}
    const c = document.createElement('canvas'), g = c.getContext('2d', {willReadFrequently: true});
    while (SC.kam === k) {
      let l = [];
      if (v.videoWidth && !document.hidden) {
        if (d) try { l = (await d.detect(v)).map(x => x.rawValue); } catch (e) { d = null; }
        if (!l.length && window.jsQR) { const s = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight)); c.width = v.videoWidth * s; c.height = v.videoHeight * s; g.drawImage(v, 0, 0, c.width, c.height); const q = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, {inversionAttempts: 'dontInvert'}); if (q && q.data) l = [q.data]; }
      }
      for (const t of l) { const a = T(t), u = k.ada.get(a) || 0; k.ada.set(a, Date.now()); if (Date.now() - u > 2500 && SC.kam === k) await hasilScan(a, true); }      // label yang masih terlihat tidak dibaca ulang
      await new Promise(r => setTimeout(r, l.length ? 60 : 110));
    }
  } catch (e) { if (SC.kam === k) { tutupKamera(); toast(/NotAllowed|Permission/.test(e.name) ? 'Izinkan kamera di browser dulu, lalu buka lagi.' : /NotFound/.test(e.name) ? 'Kamera tidak ditemukan. Pakai alat scan.' : e.message || 'Kamera tidak bisa dibuka'); } }
}
function tutupKamera() { const k = SC.kam; SC.kam = null; if (k && k.s) k.s.getTracks().forEach(x => x.stop()); const w = $('#kam'); if (w) w.remove(); }
document.addEventListener('keydown', e => { if (e.key === 'Escape') tutupKamera(); });
const tombolKamera = '<button type="button" class="btn alt tbh" data-kam><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3M7 12h10"/></svg><span>Scan kamera</span></button>';
document.addEventListener('click', e => { if (e.target.closest('[data-kam]')) bukaKamera(); });

/* ---- BARANG KELUAR ---- */
const kl = {isi: {}, gagal: [], sibuk: '', kabar: '', cari: '', pt: ''};      // isi: {kode: {n: '1', s: [nomor label]}}
/* Draft barang keluar tetap ada walau halaman ditutup, sampai Finish atau dikosongkan. */
const kunciKl = () => 'keluar_' + usaha + '_' + T(saya.nama);
const simpanKlDraf = () => { try { if (Object.keys(kl.isi).length) localStorage.setItem(kunciKl(), JSON.stringify(kl.isi)); else localStorage.removeItem(kunciKl()); } catch (e) {} const n = Object.keys(kl.isi).length, m = $('nav [data-id=keluar]'); if (m) m.dataset.jml = n || ''; };
function muatKl() { if (kl.pt === usaha || !B) return; kl.pt = usaha; try { const d = JSON.parse(localStorage.getItem(kunciKl())) || {}; Object.keys(d).forEach(k => { if (itemB(k) && !kl.isi[k] && Array.isArray(d[k].s)) kl.isi[k] = d[k]; }); } catch (e) {} }
const JKL = ['TGL KELUAR', 'NAMA SPAREPARTS', 'PART NUMBER', 'UKURAN', 'ASET', 'KODE PAKAI', 'QTY', 'BELUM DIPAKAI', 'DIINPUT OLEH', 'GUDANG'];
const barisKeluar = () => [...B.keluar].reverse().map(x => { const y = itemB(x[1]) || [x[1], '', '', '']; return {id: x[0], t: x[4], sisa: x[3], qty: x[2], oleh: x[5], s: [x[4] ? 'D:' + x[4].slice(0, 10) + ' ' + x[4].slice(11, 16) : '-', y[1], y[2] || '-', y[3] || '-', USAHA[usaha].kode, x[1], x[2], x[3], x[5] || '-', x[7] || '-']}; });
const tglKeluar = v => v[0] === '-' ? '-' : tgl(v[0].slice(2, 12)) + ' ' + v[0].slice(13);
function tambahKl(kode, seri) { muatKl(); const x = kl.isi[kode] = kl.isi[kode] || {n: '', s: []}; (seri || []).forEach(s => { if (!x.s.includes(s)) { x.s.push(s); x.n = num(bulat((keAngka(x.n) || 0) + 1)); } }); if (!seri && !x.n) x.n = '1'; x.w = Date.now(); simpanKlDraf(); }
async function halamanKeluar() {
  if (!await siapBarang('keluar', tombolXl)) return;
  $('.card').outerHTML = '<section class="card utuh" id="klf"></section><section class="card utuh" id="kld"></section>';
  $('#uxl').onclick = () => excel('Barang Keluar ' + USAHA[usaha].kode, [{nama: 'Barang keluar', judul: JKL, baris: barisKeluar().map(x => [tglKeluar(x.s), ...x.s.slice(1)])}]);
  gKeluar(); gDaftarKeluar();
}
async function bacaKeluar(file) {
  if (!file.length || kl.sibuk) return;
  kl.kabar = ''; kl.sibuk = 'Membaca foto…'; if (page === 'keluar') gKeluar();
  try {
    const r = await bacaKode(file, t => { kl.sibuk = t; if ($('#kls')) $('#kls').textContent = t; }); if (!r) return;
    Object.keys(r.kode).forEach(k => tambahKl(k, r.kode[k])); kl.gagal.push(...r.gagal);
    kl.kabar = `${num(r.label)} barcode terbaca dari ${num(file.length)} foto.`;
  } catch (e) { kl.kabar = e.message; }
  finally { kl.sibuk = ''; if (page === 'keluar' && B) gKeluar(); }
}
function gKeluar() {
  const el = $('#klf'); if (!el) return;
  muatKl(); simpanKlDraf(); const id = Object.keys(kl.isi).filter(itemB).sort((a, z) => (kl.isi[z].w || 0) - (kl.isi[a].w || 0));
  el.innerHTML = `<div class="baris"><div class="atas2">${tombolKamera}${pilihFoto('klu', kl.sibuk)}</div><input list="lop" id="kla" class="cr" placeholder="Ketik kode pakai atau nama" aria-label="Tambah barang"></div>${daftarItem()}${tandaScan()}${id.length ? `<h3 class="drf">Draft barang keluar <span class="lc">${num(id.length)} barang</span></h3>` : ''}<p class="stt" id="kls" role="status">${esc(kl.sibuk || kl.kabar)}</p>${gagalHtml(kl.gagal)}
  ${id.length ? `<div class="kbr">${id.map(k => { const x = itemB(k); return `<article data-id="${esc(k)}"><button type="button" class="btn alt kecil" data-x aria-label="Hapus ${esc(x[1])}">✕</button><label class="f">QTY<input data-angka inputmode="decimal" value="${esc(kl.isi[k].n)}" aria-label="QTY ${esc(x[1])}"></label><small class="sts"></small><dl>${satuKode(x).map(([j, v]) => `<dt>${j}</dt><dd>${esc(v)}</dd>`).join('')}<dt>QTY</dt><dd class="kq"></dd></dl></article>`; }).join('')}</div>` : ''}
  <p class="err" role="alert"></p>${id.length ? `<button class="btn" id="klo">Finish</button> <button class="btn alt" id="klk">Kosongkan</button>` : ''}`;
  $('#klu').onchange = e => { const l = [...e.target.files]; e.target.value = ''; bacaKeluar(l); };
  $('#kla').onchange = e => { if (POLA_QR.test(T(e.target.value))) return hasilScan(e.target.value); const x = cariItem(e.target.value); if (!x) { e.target.classList.add('bad'); return; } tambahKl(x[0]); gKeluar(); const i = $(`[data-id="${CSS.escape(x[0])}"] input`, el); if (i) { i.focus(); i.select(); } };
  pasangGagal(el, kl.gagal, k => tambahKl(k), gKeluar);
  el.querySelectorAll('article').forEach(a => { const k = a.dataset.id, x = itemB(k), i = $('label input', a);
    const isi = () => { const n = keAngka(i.value), lebih = n !== null && n > x[5]; $('.kq', a).textContent = n ? `${num(n)} ${x[4]}` : '-'; $('.sts', a).textContent = `Stok ${num(x[5])} ${x[4]}` + (lebih ? ', QTY melebihi stok' : ''); $('.sts', a).classList.toggle('lbhn', lebih); };
    isi(); i.oninput = () => { rapiAngka(i); kl.isi[k].n = i.value; simpanKlDraf(); i.classList.remove('bad'); isi(); const o = $('#klo'); if (o) { delete o.dataset.y; o.textContent = 'Finish'; } };
    $('[data-x]', a).onclick = () => { delete kl.isi[k]; gKeluar(); }; });
  if (!id.length) return;
  $('#klk').onclick = () => { kl.isi = {}; kl.gagal = []; kl.kabar = ''; gKeluar(); };
  $('#klo').onclick = async e => {
    if (kl.sibuk) return;
    const b = e.target, salah = id.filter(k => !(keAngka(kl.isi[k].n) > 0)), lebih = id.filter(k => keAngka(kl.isi[k].n) > itemB(k)[5]);
    if (salah.length) { $('.err', el).textContent = 'Isi QTY dulu: ' + salah.map(k => itemB(k)[1]).join(', '); salah.forEach(k => $(`[data-id="${CSS.escape(k)}"] label input`, el).classList.add('bad')); return; }
    if (lebih.length && !b.dataset.y) { b.dataset.y = 1; b.textContent = 'Tetap simpan'; $('.err', el).textContent = 'QTY melebihi stok: ' + lebih.map(k => itemB(k)[1]).join(', '); return; }
    antrikan('simpanKeluar', [id.map(k => ({kode: k, qty: keAngka(kl.isi[k].n)}))], 'Barang keluar: ' + (id.length > 1 ? num(id.length) + ' barang' : itemB(id[0])[1]));
    id.forEach(k => delete kl.isi[k]); kl.gagal = []; kl.kabar = ''; konfeti(); toast(`${num(id.length)} barang keluar tercatat`); gKeluar(); gDaftarKeluar();
  };
}
async function simpanKl(l) { const pt = usaha, r = await api('simpanKeluar', l); if (saya && usaha === pt) { pasangHasil('barang', r.barang); perbarui('dash', 'acuan'); } return r.id; }
const bisaUbah = x => x.id[0] === 'K' && (boleh('admin') || T(x.oleh) === T(saya.nama));
function gDaftarKeluar() {
  const el = $('#kld'); if (!el) return;
  if (!$('#klc')) { el.innerHTML = '<div class="baris"><b>Daftar barang keluar</b><input type="search" id="klc" class="cr" placeholder="Cari barang, kode, atau nama" aria-label="Cari barang keluar"></div><div id="klt"></div>'; $('#klc').value = kl.cari; $('#klc').oninput = e => { kl.cari = e.target.value; gDaftarKeluar(); }; }
  const q = T(kl.cari).split(/\s+/).filter(Boolean), l = barisKeluar().filter(x => q.every(k => T(x.s.join(' ')).includes(k)));
  $('#klt').innerHTML = l.length ? `<div class="tw" style="max-height:560px"><table><thead><tr>${JKL.map((j, i) => `<th class="${i === 6 || i === 7 ? 'n' : ''}">${j}</th>`).join('')}<th></th></tr></thead><tbody>${l.slice(0, 300).map(x => `<tr><td>${tglKeluar(x.s)}</td><td><b>${esc(x.s[1])}</b></td>${x.s.slice(2, 6).map(v => `<td>${esc(v)}</td>`).join('')}<td class="n">${kl.ubah === x.id ? `<input class="uq" inputmode="decimal" value="${num(x.qty)}" aria-label="QTY ${esc(x.s[1])}"><div class="aks"><button class="btn kecil" data-us>Simpan</button><button class="btn alt kecil" data-ub="">Batal</button></div>` : bisaUbah(x) ? `<button class="uqb" data-ub="${esc(x.id)}" aria-label="Ubah QTY ${esc(x.s[1])}">${num(x.qty)}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg></button>` : num(x.qty)}</td><td class="n">${x.sisa ? `<span class="lc">${num(x.sisa)}</span>` : '<span class="lc g">0</span>'}</td><td>${esc(x.s[8])}</td><td>${esc(x.s[9])}</td><td>${bisaUbah(x) && x.sisa === x.qty && kl.ubah !== x.id ? `<button class="btn alt kecil" data-bt="${esc(x.id)}">Batalkan</button>` : ''}</td></tr>`).join('')}</tbody></table></div>${l.length > 300 ? `<small>300 dari ${num(l.length)} baris</small>` : ''}` : '<p class="empty">Belum ada barang keluar</p>';
  el.querySelectorAll('[data-ub]').forEach(b => b.onclick = () => { kl.ubah = b.dataset.ub; gDaftarKeluar(); const i = $('.uq', el); if (i) { i.focus(); i.select(); } });
  const u = $('.uq', el), us = $('[data-us]', el);
  if (u) {
    const x = l.find(y => y.id === kl.ubah), pakai = bulat(x.qty - x.sisa), y = itemB(x.s[5]), maks = bulat((y ? y[5] : 0) + x.qty);
    u.oninput = () => { rapiAngka(u); u.classList.remove('bad'); delete us.dataset.y; us.textContent = 'Simpan'; };
    u.onkeydown = e => { if (e.key === 'Enter') us.click(); };
    us.onclick = async () => {
      const n = keAngka(u.value); if (!(n > 0) || n < pakai) { u.classList.add('bad'); return toast(n > 0 ? `QTY minimal ${num(pakai)}, karena sudah dipakai` : 'Isi QTY dulu'); }
      if (n === x.qty) { kl.ubah = ''; return gDaftarKeluar(); }
      if (n > maks && n > x.qty && !us.dataset.y) { us.dataset.y = 1; us.textContent = 'Tetap simpan'; return toast(`QTY melebihi stok (maksimal ${num(maks)})`); }
      const pt = usaha, w = B.keluar.find(z => z[0] === x.id); if (w) { w[2] = n; w[3] = bulat(n - pakai); } if (y) y[5] = bulat(y[5] - (n - x.qty));
      kl.ubah = ''; gKeluar(); gDaftarKeluar();
      try { const r = await api('ubahKeluar', x.id, n, x.qty); if (!saya || usaha !== pt) return; pasangHasil('barang', r); perbarui('dash', 'acuan'); toast('QTY barang keluar diubah'); gambarLagi('barang'); }
      catch (e) { if (saya && usaha === pt) { toast(e.message); pulihkan('barang'); } }
    };
  }
  el.querySelectorAll('[data-bt]').forEach(b => b.onclick = async () => { if (!b.dataset.y) { b.dataset.y = 1; b.textContent = 'Klik lagi'; return; } const w = B.keluar.find(z => z[0] === b.dataset.bt), i = w && itemB(w[1]); B.keluar = B.keluar.filter(z => z !== w); if (i) i[5] = bulat(i[5] + w[2]); gKeluar(); gDaftarKeluar(); try { await batalKl([b.dataset.bt]); toast('Barang keluar dibatalkan'); gambarLagi('barang'); } catch (e) { toast(e.message); pulihkan('barang'); } });
}
async function batalKl(id) { const pt = usaha, r = await api('batalKeluar', id); if (saya && usaha === pt) { pasangHasil('barang', r); perbarui('dash', 'acuan'); } }

/* ---- STOCK OPNAME ---- */
const op = {tab: 'hitung', isi: {}, sibuk: '', kabar: '', label: {}, cari: '', saring: 'semua', semua: false, pt: '', akhir: '', kotor: new Set(), hasil: null};      // isi: {kode: {n, s: [nomor label], w: waktu hitung}}
const drafOp = () => 'opname_' + usaha + '_' + T(saya.nama);
const simpanDraf = () => { try { if (Object.keys(op.isi).length) localStorage.setItem(drafOp(), JSON.stringify({t: HARI, o: op.isi})); else localStorage.removeItem(drafOp()); } catch (e) {} };
function kosongkanBarang() { if (saya && op.kotor.size) kirimOp(); Object.assign(op, {tab: 'hitung', isi: {}, sibuk: '', kabar: '', label: {}, cari: '', saring: 'semua', semua: false, pt: '', akhir: '', hasil: null}); op.kotor.clear(); Object.assign(kl, {isi: {}, gagal: [], sibuk: '', kabar: '', cari: '', pt: ''}); pk.pilih = null; tutupKamera(); }
function muatDraf() { if (op.pt === usaha) return; op.pt = usaha; try { const d = JSON.parse(localStorage.getItem(drafOp())); if (d && d.t === HARI && !Object.keys(op.isi).length) op.isi = Object.fromEntries(Object.entries(d.o).filter(x => itemB(x[0]) && x[1] && Array.isArray(x[1].s))); } catch (e) {} }
/* Barang satuan: stok fisik = jumlah label berbeda yang discan. Hanya barang ukuran (LTR, MTR, KG) yang jumlahnya diketik. */
const utuhB = k => { const x = itemB(k); return !!x && SATUAN_UTUH.test(T(x[4])); };
const hariOp = k => B.riwayat.find(r => T(r[0]) === T(k) && r[1].slice(0, 10) === HARI);
/* Label yang sudah dihitung hari ini, dari akun mana pun: tidak bisa discan dua kali. */
const labelHari = k => { const r = hariOp(k), x = op.isi[k]; return new Set([...(r && r[11] ? r[11].split(' ') : []), ...(x ? x.s : [])]); };
const fisikOp = k => { const x = op.isi[k], r = hariOp(k); if (!utuhB(k)) return x && x.n !== null ? x.n : r ? r[2] : 0; if (!r) return x ? x.s.length : 0; const ada = new Set(r[11] ? r[11].split(' ') : []); return bulat(r[2] + (x ? x.s.filter(s => !ada.has(s)).length : 0)); };
function tambahOp(k, seri) {
  const ada = labelHari(k), x = op.isi[k] = op.isi[k] || {n: utuhB(k) ? 0 : null, s: []}; let baru = 0;
  (seri || []).forEach(s => { if (!ada.has(s)) { ada.add(s); x.s.push(s); baru++; } });
  if (utuhB(k)) x.n = x.s.length; x.w = Date.now(); return baru;
}
/* Tersimpan sendiri sesaat setelah discan; scan berikutnya tidak perlu menunggu. */
function simpanOpNanti(...k) { k.forEach(x => op.kotor.add(x)); clearTimeout(op.t); op.t = setTimeout(kirimOp, 1500); }
function kirimOp() {
  clearTimeout(op.t); if (!saya || !op.kotor.size) return;
  const o = {}; op.kotor.forEach(k => { const x = op.isi[k]; if (!x) o[k] = [null]; else if (utuhB(k)) o[k] = [x.n, x.w, [...x.s]]; else if (x.n !== null) o[k] = [x.n, x.w, [...x.s]]; }); op.kotor.clear();
  if (Object.keys(o).length) antrikan('simpanOpname', [o], 'Stock opname: ' + num(Object.keys(o).length) + ' barang', {gabung: 1});
}
/* Hasil terakhir tiap kode pakai, dilanjutkan dengan barang keluar sesudahnya. */
const JOP = ['KODE PAKAI', 'NAMA SPAREPARTS', 'PART NUMBER', 'UKURAN', 'SATUAN', 'STOK MENURUT OPNAME', 'BARANG KELUAR SETELAH OPNAME', 'SISA STOK AKHIR', 'STOK SISTEM', 'SELISIH', 'TGL OPNAME', 'DIINPUT OLEH'];
function hasilOp() {
  const o = new Map(), kel = new Map(); B.riwayat.forEach(r => { const k = T(r[0]), x = o.get(k); if (!x || r[1] >= x[1]) o.set(k, r); });
  B.keluar.forEach(x => { const k = T(x[1]); (kel.get(k) || kel.set(k, []).get(k)).push(x); });
  return [...o].map(([k, r]) => { const x = itemB(k), stok = x ? x[5] : 0, keluar = bulat((kel.get(k) || []).reduce((a, y) => a + (y[4] > r[1] ? y[2] : 0), 0)), akhir = bulat(r[2] - keluar), n = bulat(akhir - stok);
    return {n: n, t: r[1], s: [r[0], x ? x[1] : r[6], (x ? x[2] : r[7]) || '-', (x ? x[3] : r[8]) || '-', x ? x[4] : r[9], r[2], keluar, akhir, stok, n, 'D:' + r[1].slice(0, 10), r[5]]}; }).sort((a, z) => Math.abs(z.n) - Math.abs(a.n) || (a.t < z.t ? 1 : -1));
}
const JBL = ['KODE PAKAI', 'NAMA SPAREPARTS', 'PART NUMBER', 'UKURAN', 'SATUAN', 'STOK SISTEM'];
const belumOp = () => { const ada = new Set(B.riwayat.map(r => T(r[0]))); return B.item.filter(x => x[5] > 0 && !ada.has(T(x[0]))).map(x => ({t: '', s: [x[0], x[1], x[2] || '-', x[3] || '-', x[4], x[5]]})); };
async function halamanOpname() {
  if (!await siapBarang('opname', tombolXl)) return;
  muatDraf();
  $('.card').outerHTML = `<div class="seg noprint" id="osg" role="group"><button data-o="hitung">Hitung Stok</button><button data-o="hasil">Hasil Opname</button>${boleh('stok') ? '<button data-o="excel">Upload Excel</button>' : ''}<button data-o="label">Cetak Barcode</button></div><section class="card utuh" id="opn"></section>`;
  document.querySelectorAll('#osg [data-o]').forEach(b => b.onclick = () => { op.tab = b.dataset.o; gOpname(); });
  $('#uxl').onclick = unduhOpname;
  gOpname();
}
/* Lembar pertama bisa diubah lalu diupload lagi. Lembar tersembunyi menyimpan angka saat diunduh, supaya barang yang keluar sesudahnya tetap terhitung. */
const JST = ['KODE PAKAI', 'NAMA SPAREPARTS', 'PART NUMBER', 'UKURAN', 'SATUAN', 'STOK SISTEM', 'STOK FISIK', 'SELISIH', 'STOK AKHIR'];
function unduhOpname() {
  const H = new Map(hasilOp().map(x => [T(x.s[0]), x.s])), isi = B.item.map(x => { const h = H.get(T(x[0])), f = h ? h[7] : ''; return [x[0], x[1], x[2] || '-', x[3] || '-', x[4], x[5], f, h ? h[9] : '', h ? Math.max(0, f) : x[5]]; });
  isi.sort((a, z) => (z[6] !== '') - (a[6] !== '') || !!z[5] - !!a[5]);
  excel('Stock Opname ' + USAHA[usaha].kode, [{nama: 'STOK', judul: JST, baris: isi}, {nama: 'Hasil opname', judul: JOP, baris: S(hasilOp())}, {nama: 'Belum diopname', judul: JBL, baris: S(belumOp())}, {nama: 'Riwayat', judul: ['TANGGAL', ...JBL, 'SISA STOK MENURUT OPNAME', 'SELISIH', 'DIINPUT OLEH', 'GUDANG'], baris: [...B.riwayat].reverse().map(r => [tgl(r[1].slice(0, 10)) + ' ' + r[1].slice(11, 16), r[0], r[6], r[7] || '-', r[8] || '-', r[9], r[3], r[2], r[4], r[5], r[10] || '-'])},
    {nama: 'DATA SISTEM', sembunyi: 1, judul: ['WAKTU', Date.now() + GESER_JAM, USAHA[usaha].kode, ''], baris: isi.map(x => [x[0], x[5], x[6], x[8]])}]);
}
function gOpname() {
  const el = $('#opn'); if (!el) return;
  document.querySelectorAll('#osg [data-o]').forEach(b => b.classList.toggle('on', b.dataset.o === op.tab));
  if (op.tab === 'hasil') return gHasilOp(el);
  if (op.tab === 'label') return gLabel(el);
  if (op.tab === 'excel') return gExcelOp(el);
  const id = Object.keys(op.isi).filter(itemB).sort((a, z) => (z === op.akhir) - (a === op.akhir) || op.isi[z].w - op.isi[a].w), jml = id.reduce((a, k) => a + op.isi[k].s.length, 0);
  el.innerHTML = `<div class="baris"><div class="atas2">${tombolKamera}<span class="siapscan"><i></i>Siap menerima scan</span></div>${boleh('admin') ? '<input list="lop" id="oad" class="cr" placeholder="Ketik kode pakai atau nama" aria-label="Tambah barang">' : ''}</div>${boleh('admin') ? daftarItem() : ''}${tandaScan()}<p class="stt" id="ops" role="status">${esc(op.sibuk || op.kabar || (id.length ? `${num(jml)} label, ${num(id.length)} barang` : ''))}</p>
  ${id.length ? `<div class="tw" style="margin-top:14px"><table class="oph"><thead><tr><th>NAMA SPAREPARTS</th><th>PART NUMBER</th><th>UKURAN</th><th>KODE PAKAI</th><th class="n">STOK SISTEM</th><th class="n">STOK FISIK</th><th class="n">SELISIH</th><th></th></tr></thead><tbody>${id.map(k => { const x = itemB(k), n = op.isi[k].n; return `<tr data-id="${esc(k)}" class="${k === op.akhir ? 'baru' : ''}"><td><b>${esc(x[1])}</b></td><td>${esc(x[2] || '-')}</td><td>${esc(x[3] || '-')}</td><td>${esc(x[0])}</td><td class="n">${num(x[5])} ${esc(x[4])}</td><td class="n">${utuhB(k) ? `<b class="fsk">${num(fisikOp(k))}</b>` : `<input data-angka inputmode="decimal" value="${n === null ? '' : String(n).replace('.', ',')}" aria-label="Stok fisik ${esc(x[1])}">`}</td><td class="n osl"></td><td><button type="button" class="btn alt kecil" data-ox aria-label="Hapus ${esc(x[1])}">✕</button></td></tr>`; }).join('')}</tbody></table></div>` : ''}
  ${id.length ? '<p style="margin:16px 0 0"><button class="btn" id="ofi">Lihat hasil</button> <button class="btn alt" id="okk">Bersihkan daftar</button></p>' : ''}`;
  const beda = tr => { const k = tr.dataset.id, n = utuhB(k) ? fisikOp(k) : op.isi[k].n, d = n === null ? null : bulat(n - itemB(k)[5]); $('.osl', tr).innerHTML = d === null ? '' : `<span class="lc ${d ? d < 0 ? 'r' : '' : 'g'}">${d > 0 ? '+' : ''}${num(d)}</span>`; };
  el.querySelectorAll('tr[data-id]').forEach(tr => { const i = $('input', tr), k = tr.dataset.id; beda(tr);
    if (i) { rapiAngka(i); i.oninput = () => { rapiAngka(i); op.isi[k].n = keAngka(i.value); op.isi[k].w = Date.now(); beda(tr); simpanDraf(); if (op.isi[k].n !== null) simpanOpNanti(k); }; }
    $('[data-ox]', tr).onclick = e => { if (!e.target.dataset.y) { e.target.dataset.y = 1; e.target.textContent = 'Hapus?'; return; } delete op.isi[k]; simpanDraf(); simpanOpNanti(k); gOpname(); }; });
  if ($('#oad')) $('#oad').onchange = e => { const v = T(e.target.value), x = cariItem(v); if (POLA_QR.test(v)) return hasilScan(v); if (!x) { e.target.classList.add('bad'); return; } tambahOp(x[0]); op.akhir = x[0]; simpanDraf(); if (utuhB(x[0])) simpanOpNanti(x[0]); gOpname(); const i = $(`tr[data-id="${CSS.escape(x[0])}"] input`, el); if (i) i.focus(); };
  if (!id.length) return;
  $('#okk').onclick = () => { kirimOp(); op.isi = {}; op.kabar = ''; op.akhir = ''; simpanDraf(); gOpname(); };
  $('#ofi').onclick = () => { kirimOp(); op.tab = 'hasil'; gOpname(); };
}
/* ---- Upload Excel untuk menyesuaikan stok ---- */
async function bacaXlsx(file) {
  const b = new Uint8Array(await file.arrayBuffer()), v = new DataView(b.buffer), td = new TextDecoder(), isi = {};
  let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('File ini bukan Excel .xlsx. Simpan ulang sebagai Excel Workbook (.xlsx).');
  for (let i = 0, p = v.getUint32(e + 16, true), n = v.getUint16(e + 10, true); i < n; i++) { const pn = v.getUint16(p + 28, true); isi[td.decode(b.subarray(p + 46, p + 46 + pn))] = [v.getUint16(p + 10, true), v.getUint32(p + 20, true), v.getUint32(p + 42, true)]; p += 46 + pn + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
  const xml = async nama => { const x = isi[nama.replace(/^\//, '')]; if (!x) return null; const d = x[2] + 30 + v.getUint16(x[2] + 26, true) + v.getUint16(x[2] + 28, true), r = b.subarray(d, d + x[1]); if (x[0] && x[0] !== 8) throw new Error('File Excel ini tidak bisa dibaca');
    return new DOMParser().parseFromString(x[0] ? await new Response(new Blob([r]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : td.decode(r), 'application/xml'); };
  const semua = (d, n) => d ? [...d.getElementsByTagNameNS('*', n)] : [], teks = d => semua(d, 't').filter(x => x.parentNode.localName !== 'rPh').map(x => x.textContent).join('');
  const wb = await xml('xl/workbook.xml'); if (!wb) throw new Error('File Excel ini tidak bisa dibaca');
  const rel = Object.fromEntries(semua(await xml('xl/_rels/workbook.xml.rels'), 'Relationship').map(x => [x.getAttribute('Id'), x.getAttribute('Target')])), str = semua(await xml('xl/sharedStrings.xml'), 'si').map(teks), hasil = [];
  for (const s of semua(wb, 'sheet')) {
    const id = [...s.attributes].find(a => a.localName === 'id' && a.name !== 'sheetId'), t = id && rel[id.value], d = t && await xml(t[0] === '/' ? t : 'xl/' + t); if (!d) continue;
    hasil.push({nama: s.getAttribute('name'), baris: semua(d, 'row').map(r => { const o = []; semua(r, 'c').forEach((c, i) => { const h = /^[A-Z]+/.exec(c.getAttribute('r') || ''), k = h ? [...h[0]].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1 : i, j = c.getAttribute('t'), n = semua(c, 'v')[0], w = n ? n.textContent : '';
      o[k] = j === 's' ? str[+w] || '' : j === 'inlineStr' ? teks(c) : j === 'str' || j === 'e' ? w : w === '' ? '' : +w; }); return Array.from(o, x => x === undefined ? '' : x); })});
  }
  return hasil;
}
/* Baris yang stoknya berubah di file. Yang dipakai: STOK AKHIR; bila tidak diubah, STOK FISIK atau STOK SISTEM yang diubah. */
function bacaPerubahan(L) {
  const ds = L.find(x => x.nama === 'DATA SISTEM'), k0 = ds && ds.baris[0], cari = (r, ...n) => r.findIndex(x => n.includes(T(x)));
  let s = null, h = -1; for (const x of L) { if (x === ds) continue; h = x.baris.slice(0, 12).findIndex(r => cari(r, 'KODE PAKAI') >= 0 && cari(r, 'STOK AKHIR', 'SISA STOK AKHIR', 'STOK FISIK', 'STOK SISTEM') >= 0); if (h >= 0) { s = x; break; } }
  if (!s) throw new Error('Kolom KODE PAKAI dan STOK AKHIR tidak ditemukan. Pakai file dari tombol Unduh Excel.');
  if (k0 && T(k0[2]) !== USAHA[usaha].kode) throw new Error(`File ini milik ${k0[2]}, sedangkan yang terbuka ${USAHA[usaha].kode}.`);
  const j = s.baris[h], K = cari(j, 'KODE PAKAI'), A = cari(j, 'STOK AKHIR', 'SISA STOK AKHIR'), F = cari(j, 'STOK FISIK'), Y = cari(j, 'STOK SISTEM'), lama = new Map(ds ? ds.baris.slice(1).map(r => [T(r[0]), r]) : []);
  const angka = (r, i) => { const v = i < 0 ? '' : r[i]; return typeof v === 'number' ? bulat(v) : v === undefined || !String(v).trim() || String(v).trim() === '-' ? null : keAngka(String(v).trim()) === null ? NaN : keAngka(String(v).trim()); }, isi = {}, salah = [], ada = new Set();
  s.baris.slice(h + 1).forEach(r => {
    const kode = T(r[K] === undefined ? '' : r[K]); if (!kode) return;
    const x = itemB(kode), l = lama.get(kode), a = angka(r, A), f = angka(r, F), y = angka(r, Y), sm = (u, w) => u === null || w === undefined || (w === '' ? false : u === w);
    if (!x) return salah.push([kode, 'Kode tidak ada di data ' + USAHA[usaha].kode]);
    if (ada.has(kode)) return salah.push([kode, 'Kode ini ada dua kali di file, dipakai yang pertama']); ada.add(kode);
    const n = l ? !sm(a, l[3]) ? a : !sm(f, l[2]) ? f : !sm(y, l[1]) ? y : a : a !== null ? a : f !== null ? f : y, dasar = l ? l[1] : null;
    if (n === null) return; if (n === (l ? dasar : x[5])) return;
    if (Number.isNaN(n) || n < 0) return salah.push([kode, 'Angka stoknya tidak benar']);
    isi[x[0]] = [n, dasar];
  });
  return {isi: isi, salah: salah, t: k0 && typeof k0[1] === 'number' ? k0[1] : 0};
}
async function unggahExcel(file) {
  if (!file || op.sibuk) return;
  const pt = usaha, siapa = saya; op.sibuk = 'Membaca file…'; op.hasil = null; gOpname();
  try {
    await muatBarang(); const p = bacaPerubahan(await bacaXlsx(file)), n = Object.keys(p.isi).length;
    if (!n) op.hasil = {teks: 'Tidak ada stok yang berubah di file ini.', baris: [], salah: p.salah};
    else {
      op.sibuk = `Menyesuaikan ${num(n)} barang…`; if (page === 'opname') gOpname();
      const id = 'x' + Date.now().toString(36) + '-' + seriBaru() + seriBaru(), kirim = () => api('kirim', id, 'sesuaikanStok', [p.isi, {t: p.t, nama: file.name}]);
      let h; try { h = await kirim(); } catch (e) { if (!TUNDA.test(e.message)) throw e; h = await kirim(); }
      if (saya !== siapa || usaha !== pt) return;
      const r = h.hasil; if (r) pasangHasil('barang', r.barang); else await muatBarang(true);
      op.hasil = {teks: r && !r.n ? 'File ini sudah pernah dipakai, stoknya sudah sesuai.' : `Stok ${num(r ? r.n : n)} barang sudah disesuaikan dengan file.`, baris: r ? r.baris : [], salah: p.salah}; perbarui('dash', 'acuan'); if (!r || r.n) konfeti();
    }
  } catch (e) { op.hasil = {er: e.message}; }
  finally { op.sibuk = ''; if (saya === siapa && usaha === pt && page === 'opname') gOpname(); }
}
function gExcelOp(el) {
  const z = B.sesuai, h = op.hasil;
  el.innerHTML = `<ol class="lkh"><li><b>Unduh</b><span>File berisi semua stok, hasil opname, dan selisihnya.</span><button type="button" class="btn alt kecil" id="oxd">Unduh Excel</button></li><li><b>Ubah kolom STOK AKHIR</b><span>Barang yang sudah diopname terisi stok fisiknya.</span></li><li><b>Upload</b><span>Stok langsung mengikuti file.</span><label class="btn unggahb ${op.sibuk ? 'mati' : ''}">Upload Excel<input type="file" id="oxu" accept=".xlsx" ${op.sibuk ? 'disabled' : ''} aria-label="Upload Excel"></label></li></ol>
  <p class="stt" role="status">${esc(op.sibuk || h && h.teks || '')}</p><p class="err" role="alert">${esc(h && h.er || '')}</p>
  ${h && h.baris && h.baris.length ? `<div class="tw" style="margin-top:12px;max-height:440px"><table><thead><tr><th>KODE PAKAI</th><th>NAMA SPAREPARTS</th><th class="n">STOK SEBELUM</th><th class="n">PENYESUAIAN</th><th class="n">STOK SESUDAH</th></tr></thead><tbody>${h.baris.map(r => `<tr><td>${esc(r[0])}</td><td><b>${esc(r[1])}</b></td><td class="n">${num(r[2])}</td><td class="n"><span class="lc ${r[3] < 0 ? 'r' : 'g'}">${r[3] > 0 ? '+' : ''}${num(r[3])}</span></td><td class="n"><b>${num(r[4])}</b></td></tr>`).join('')}</tbody></table></div>` : ''}
  ${h && h.salah && h.salah.length ? `<div class="kotak"><h4>Baris yang dilewati</h4>${h.salah.slice(0, 50).map(x => `<p>${esc(x[0])}: ${esc(x[1])}</p>`).join('')}</div>` : ''}
  ${z ? `<div class="baris akhirx"><span>Upload terakhir: <b>${esc(z.ket)}</b>, ${num(z.n)} barang, ${tgl(z.t.slice(0, 10))} ${z.t.slice(11, 16)}, ${esc(z.oleh)}</span><button type="button" class="btn alt kecil" id="oxb">Batalkan</button></div>` : ''}`;
  $('#oxd').onclick = unduhOpname; $('#oxu').onchange = e => { const f = e.target.files[0]; e.target.value = ''; unggahExcel(f); };
  if (z) $('#oxb').onclick = async e => { const b = e.target; if (!b.dataset.y) { b.dataset.y = 1; b.textContent = 'Klik lagi untuk mengembalikan stok'; return; } b.disabled = true; b.textContent = 'Mengembalikan…'; try { const pt = usaha, r = await api('batalSesuai', z.id); if (usaha !== pt) return; pasangHasil('barang', r); op.hasil = {teks: 'Stok dikembalikan seperti sebelum upload.'}; perbarui('dash', 'acuan'); if (page === 'opname') gOpname(); } catch (x) { toast(x.message); b.disabled = false; b.textContent = 'Batalkan'; } };
}
function gHasilOp(el) {
  const R = hasilOp(), P = {semua: ['Sudah diopname', R], minus: ['Kurang dari sistem', R.filter(x => x.n < 0)], plus: ['Lebih dari sistem', R.filter(x => x.n > 0)], sama: ['Sesuai', R.filter(x => !x.n)], belum: ['Belum diopname', belumOp()]}, dot = {minus: 'r', plus: 'b', sama: 'g', belum: 'y'};
  el.innerHTML = `<div class="kpis">${Object.keys(P).map(k => kpi(k, P[k][0], P[k][1].length, op.saring === k, dot[k])).join('')}</div><div class="detail"></div>`;
  el.querySelectorAll('.kpi').forEach(b => b.onclick = () => { op.saring = b.dataset.k; gHasilOp(el); });
  tabel($('.detail', el), op.saring === 'belum' ? JBL : JOP, P[op.saring][1], {nama: P[op.saring][0], sel: boleh('admin') && op.saring !== 'belum' ? (x, i, v) => i === 5 ? `<td class="n" data-uo="${esc(x.s[0])}"><button type="button" class="uqb" aria-label="Ubah stok opname ${esc(x.s[1])}">${num(v)}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg></button></td>` : '' : null});
  $('.detail', el).onclick = e => { const b = e.target.closest('.uqb'); if (b) ubahHasilOp(b.parentNode, el); };
}
/* Hasil opname hanya bisa diubah admin. Kotak isiannya muncul di tempat angkanya. */
function ubahHasilOp(td, el) {
  const x = hasilOp().find(y => y.s[0] === td.dataset.uo); if (!x) return;
  const lama = x.s[5]; td.innerHTML = `<input class="uq" inputmode="decimal" value="${String(lama).replace('.', ',')}" aria-label="Stok menurut opname ${esc(x.s[1])}"><div class="aks"><button type="button" class="btn kecil" data-s>Simpan</button><button type="button" class="btn alt kecil" data-b>Batal</button><button type="button" class="btn alt kecil" data-h>Hapus</button></div>`;
  const i = $('input', td), q = $('input[type=search]', el), ulang = () => { const c = q ? q.value : ''; gHasilOp(el); const z = $('input[type=search]', el); if (c && z) { z.value = c; z.dispatchEvent(new Event('input')); } };
  i.focus(); i.select(); i.oninput = () => { rapiAngka(i); i.classList.remove('bad'); }; i.onkeydown = e => { if (e.key === 'Enter') $('[data-s]', td).click(); if (e.key === 'Escape') ulang(); };
  const kirim = async n => {
    const pt = usaha, r = B.riwayat.find(y => T(y[0]) === T(x.s[0]) && y[1] === x.t);
    if (r) { if (n === null) B.riwayat = B.riwayat.filter(y => y !== r); else { r[4] = bulat(r[4] + n - lama); r[2] = n; } }
    if (op.isi[x.s[0]]) { delete op.isi[x.s[0]]; simpanDraf(); }
    ulang();
    try { const h = await api('ubahOpname', x.s[0], x.t, n, lama); if (!saya || usaha !== pt) return; pasangHasil('barang', h); toast(n === null ? 'Hasil opname dihapus' : 'Hasil opname diubah'); if (page === 'opname' && op.tab === 'hasil' && !$('#opn .uq')) ulang(); }
    catch (e) { if (saya && usaha === pt) { toast(e.message); pulihkan('barang'); denyutSegera(0); } }
  };
  $('[data-b]', td).onclick = ulang;
  $('[data-s]', td).onclick = () => { const n = keAngka(i.value); if (n === null || n < 0) { i.classList.add('bad'); return; } if (n === lama) return ulang(); kirim(n); };
  $('[data-h]', td).onclick = e => { if (!e.target.dataset.y) { e.target.dataset.y = 1; e.target.textContent = 'Klik lagi'; return; } kirim(null); };
}
/* ---- Cetak barcode ----
 * Nomor label acak dibuat saat dicetak, jadi mencetak ulang tidak membuat label kembar. */
const seriBaru = () => [...crypto.getRandomValues(new Uint8Array(5))].map(b => '0123456789ABCDEFGHJKMNPQRSTVWXYZ'[b & 31]).join('');
function gambarQR(t) { const q = qrcode(0, 'M'); q.addData(t, 'Alphanumeric'); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`; return `<svg viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path d="${d}"/></svg>`; }
/* Ukuran label dalam milimeter, diingat di perangkat ini: [nama, lebar, tinggi, ukuran barcode]. */
const UKURAN = {kecil: ['Kecil', 40, 20, 15], sedang: ['Sedang', 63, 32, 24], besar: ['Besar', 94, 48, 38], sendiri: ['Atur sendiri', 70, 35, 27]}, BATAS_LABEL = {p: [20, 190, 'Lebar'], t: [15, 150, 'Tinggi'], q: [10, 140, 'Barcode']};
function ukuranLabel() {
  let u = {}; try { u = JSON.parse(localStorage.getItem('label_ukuran')) || {}; } catch (e) {}
  const j = UKURAN[u.j] ? u.j : 'sedang', d = UKURAN[j], h = {j: j, k: u.k === 'roll' ? 'roll' : 'a4', p: d[1], t: d[2], q: d[3]};
  if (j === 'sendiri') Object.keys(BATAS_LABEL).forEach(x => { const n = +u[x]; if (n) h[x] = Math.min(BATAS_LABEL[x][1], Math.max(BATAS_LABEL[x][0], n)); });
  h.q = Math.min(h.q, h.p - 2, h.t - 2);
  h.tegak = h.p - h.q < 19;      // tulisan di bawah barcode bila di sampingnya tidak muat
  const sisa = h.tegak ? h.t - h.q - 3 : h.t - 3, lebar = h.tegak ? h.p - 3 : h.p - h.q - 5;
  h.baris = sisa >= 21 ? 5 : sisa >= 15 ? 3 : sisa >= 7 ? 2 : sisa >= 3 ? 1 : 0;      // baris yang muat: nama, part number, ukuran, aset, kode pakai
  h.f = Math.min(1.9, Math.max(.7, Math.min(lebar / 33, sisa / [1, 4, 9, 17, 0, 27][h.baris])));
  return h;
}
const simpanUkuran = u => { try { localStorage.setItem('label_ukuran', JSON.stringify(u)); } catch (e) {} };
const gayaLabel = u => `--lp:${u.p}mm;--lt:${u.t}mm;--lq:${u.q}mm;--lf:${u.f.toFixed(2)}`;
const isiLabel = (x, seri, u) => { const k = `<small class="kd">${esc(x[0])}</small>`, n = `<b>${esc(x[1])}</b>`, pn = x[2] ? `<small>PN: ${esc(x[2])}</small>` : '', r = [n, pn, x[3] ? `<small>Ukuran: ${esc(x[3])}</small>` : '', `<small>Aset: ${esc(x[4])}</small>`, k];
  return `<div class="${u.tegak ? 'tegak' : ''}">${gambarQR(T(x[0]) + '/' + seri)}${u.baris ? `<span>${u.baris === 5 ? r.join('') : u.baris === 3 ? n + pn + k : u.baris === 2 ? n + k : k}</span>` : ''}</div>`; };
/* Pilihan ukuran dengan contoh berukuran asli. contoh: fungsi yang mengembalikan isi satu label. */
function pasangUkuran(w, contoh) {
  if (!w) return;
  const u = ukuranLabel(), pil = (o, v, n, d) => `<button type="button" data-${d}="${o}" class="${v === o ? 'on' : ''}" aria-pressed="${v === o}">${n}</button>`;
  w.className = 'lbu';
  w.innerHTML = `<div class="lbk"><b>Ukuran barcode</b><div class="seg" role="group" aria-label="Ukuran barcode">${Object.keys(UKURAN).map(k => pil(k, u.j, UKURAN[k][0], 'lu')).join('')}</div>${u.j === 'sendiri' ? `<div class="lbi">${Object.keys(BATAS_LABEL).map(k => `<label class="f">${BATAS_LABEL[k][2]} (mm)<input inputmode="numeric" data-lb="${k}" value="${u[k]}"></label>`).join('')}</div>` : `<small>Label ${u.p} x ${u.t} mm, barcode ${u.q} mm</small>`}<b>Dicetak di</b><div class="seg" role="group" aria-label="Kertas">${pil('a4', u.k, 'Kertas A4', 'lk')}${pil('roll', u.k, 'Printer label', 'lk')}</div></div><div class="lbx" style="${gayaLabel(u)}" aria-label="Contoh label ukuran asli"></div>`;
  const ganti = (o, f) => { simpanUkuran({...u, ...o}); pasangUkuran(w, contoh); if (f) { const i = $(`[data-lb="${f}"]`, w); if (i) i.focus(); } };
  w.querySelectorAll('[data-lu]').forEach(b => b.onclick = () => ganti(b.dataset.lu === 'sendiri' ? {j: 'sendiri'} : {j: b.dataset.lu}));
  w.querySelectorAll('[data-lk]').forEach(b => b.onclick = () => ganti({k: b.dataset.lk}));
  w.querySelectorAll('[data-lb]').forEach(i => i.onchange = () => { const n = Math.round(keAngka(i.value) || 0); ganti(n ? {[i.dataset.lb]: n} : {}); });
  siapkanBuat().then(() => { const x = contoh(); if (x && w.isConnected) $('.lbx', w).innerHTML = isiLabel(x, 'AAAAA', u); }, () => {});
}
const labelAwal = (n, s) => SATUAN_UTUH.test(T(s)) ? Math.max(1, Math.min(100, Math.ceil(n))) : 1;
/* l: [[kode, nama, part, ukuran, aset, jumlah label]] */
async function cetakLabel(l) {
  const jml = jumlahKan(l, x => x[5]);
  if (!jml) throw new Error('Isi jumlah label dulu');
  if (jml > 600) throw new Error('Maksimal 600 label sekali cetak');
  const rusak = l.find(x => !POLA_QR.test(T(x[0]) + '/00000')); if (rusak) throw new Error('Kode pakai tidak bisa dijadikan barcode: ' + rusak[0]);
  await siapkanBuat();
  let w = $('#lbl'); if (w) w.remove(); w = document.createElement('div'); w.id = 'lbl';
  const u = ukuranLabel(); w.style.cssText = gayaLabel(u); w.className = u.k;
  let g = $('#lbg'); if (!g) { g = document.createElement('style'); g.id = 'lbg'; document.head.append(g); }
  g.textContent = `@page lbl{size:${u.k === 'roll' ? `${u.p}mm ${u.t}mm` : 'A4'};margin:${u.k === 'roll' ? 0 : '8mm'}}`;
  w.innerHTML = l.flatMap(x => Array.from({length: x[5]}, () => isiLabel(x, seriBaru(), u))).join('');
  $('#main').append(w); cetak('Barcode ' + l[0][4] + ' ' + tgl(HARI).replace(/\//g, '-'), 'cetaklabel');
}
function gLabel(el) {
  const baris = () => { const q = T(op.cari).split(/\s+/).filter(Boolean); return B.item.filter(x => (op.semua || x[5] > 0 || op.label[x[0]]) && q.every(k => T(x.slice(0, 4).join(' ')).includes(k))).reverse(); };
  const isi = () => { const b = baris(), p = Object.keys(op.label), jml = jumlahKan(p, k => op.label[k]);
    $('#olj').textContent = `Cetak ${num(jml)} label`; $('#olj').disabled = !jml; $('#olh').hidden = !jml; $('#ola').textContent = `Pilih semua (${num(b.length)})`;
    $('#olt').innerHTML = b.slice(0, 300).map(x => `<tr data-id="${esc(x[0])}"><td><input type="checkbox" ${op.label[x[0]] ? 'checked' : ''} aria-label="Pilih ${esc(x[1])}"></td><td><b>${esc(x[1])}</b></td><td>${esc(x[2] || '-')}</td><td>${esc(x[3] || '-')}</td><td>${esc(x[0])}</td><td>${x[6] ? tgl(x[6]) : '-'}</td><td class="n">${num(x[5])} ${esc(x[4])}</td><td><input inputmode="numeric" class="olq" value="${op.label[x[0]] || ''}" aria-label="Jumlah label ${esc(x[1])}"></td></tr>`).join('') || '<tr><td class="empty" colspan="8">Tidak ada data</td></tr>'; $('#olb').textContent = b.length > 300 ? `300 dari ${num(b.length)} baris` : ''; };
  el.innerHTML = `<div class="baris"><div class="atas2"><input type="search" id="olc" class="cr" placeholder="Cari nama, part number, atau kode pakai" aria-label="Cari barang" value="${esc(op.cari)}"><label class="ctg"><input type="checkbox" id="ols" ${op.semua ? 'checked' : ''}> Termasuk stok habis</label></div><div class="atas2"><button class="btn alt kecil" id="ola"></button><button class="btn alt kecil" id="olh">Kosongkan</button><button class="btn" id="olj"></button></div></div><p class="err" role="alert"></p><div id="olu"></div><div class="tw" style="max-height:560px"><table class="oph"><thead><tr><th></th><th>NAMA SPAREPARTS</th><th>PART NUMBER</th><th>UKURAN</th><th>KODE PAKAI</th><th>TGL PURCHASE</th><th class="n">SISA STOK</th><th>JUMLAH LABEL</th></tr></thead><tbody id="olt"></tbody></table></div><small id="olb"></small>`;
  const contoh = () => { const x = itemB(Object.keys(op.label)[0] || '') || baris()[0]; return x && [x[0], x[1], x[2], x[3], USAHA[usaha].kode]; };
  pasangUkuran($('#olu'), contoh); isi(); $('#olc').oninput = e => { op.cari = e.target.value; isi(); };
  const awal = k => { const x = itemB(k); return x[5] > 0 ? labelAwal(x[5], x[4]) : 1; };
  $('#ols').onchange = e => { op.semua = e.target.checked; isi(); };
  $('#ola').onclick = () => { baris().forEach(x => op.label[x[0]] = op.label[x[0]] || awal(x[0])); isi(); };
  $('#olh').onclick = () => { op.label = {}; isi(); };
  $('#olt').onchange = e => { const k = e.target.closest('tr').dataset.id, n = e.target.type === 'checkbox' ? e.target.checked ? awal(k) : 0 : Math.max(0, Math.min(200, parseInt(e.target.value) || 0)); if (n) op.label[k] = n; else delete op.label[k]; const g = $('.tw', el), t = g.scrollTop; isi(); g.scrollTop = t; };
  $('#olj').onclick = async () => { $('.err', el).textContent = ''; try { await cetakLabel(Object.keys(op.label).filter(itemB).map(k => { const x = itemB(k); return [x[0], x[1], x[2], x[3], USAHA[usaha].kode, op.label[k]]; })); } catch (e) { $('.err', el).textContent = e.message; } };
}
/* Barcode item satu Purchase Order. */
function gLabelPO(p) {
  const el = $('#plb'); if (!el) return;
  if (!el.hidden) { el.hidden = true; return; }
  const st1 = v => String(v ?? '').trim() === '-' ? '' : String(v ?? '').trim(), it = p.item.filter(x => x.E);
  el.hidden = false;
  el.innerHTML = `<div class="tw"><table class="oph"><thead><tr><th>NAMA SPAREPARTS</th><th>PART NUMBER</th><th>UKURAN</th><th>KODE PAKAI</th><th class="n">QTY</th><th>JUMLAH LABEL</th></tr></thead><tbody>${it.map((x, i) => `<tr><td><b>${esc(x.V)}</b></td><td>${esc(x.Y)}</td><td>${esc(x.Z)}</td><td>${esc(x.E)}</td><td class="n">${num(x.AF)} ${esc(x.AH)}</td><td><input inputmode="numeric" class="olq" data-i="${i}" value="${labelAwal(+x.AF || 1, x.AH)}" aria-label="Jumlah label ${esc(x.V)}"></td></tr>`).join('')}</tbody></table></div><div id="plu"></div><p class="err" role="alert"></p><button class="btn kecil" id="plc">Cetak barcode</button>`;
  pasangUkuran($('#plu'), () => it[0] && [it[0].E, st1(it[0].V), st1(it[0].Y), st1(it[0].Z), st1(p.aset)]);
  $('#plc').onclick = async () => { try { $('.err', el).textContent = ''; await cetakLabel([...el.querySelectorAll('[data-i]')].map(i => { const x = it[+i.dataset.i]; return [x.E, st1(x.V), st1(x.Y), st1(x.Z), st1(p.aset), Math.max(0, Math.min(200, parseInt(i.value) || 0))]; }).filter(x => x[5])); } catch (e) { $('.err', el).textContent = e.message; } };
}

/* ---- PEMAKAIAN: KODE PAKAI lebih dulu, lalu pilih barang keluarnya ---- */
const pk = {pilih: null};
const keluarKode = k => B ? B.keluar.filter(x => T(x[1]) === T(k) && x[3] > 0) : [];
/* Kolom formulir yang isinya sudah ada di barang keluar. */
function isiDariKeluar(fm, x) {
  pk.pilih = x[0];
  const isi = (id, v) => { const i = fm.elements[id]; if (!i || !v) return; i.value = v; if ('angka' in i.dataset) rapiAngka(i); i.classList.remove('bad'); i.classList.add('terbaca'); };
  isi('BG', String(x[3]).replace('.', ',')); if (x[4]) isi('AY', x[4].slice(0, 10)); isi('AE', 'Yes'); kunciTgl(fm, x);
}
/* TGL PENGAMBILAN mengikuti barang keluar yang dipilih, jadi tidak diisi sendiri. */
function kunciTgl(fm, x) { const i = fm.elements.AY, k = !!(x && x[4]); if (!i) return; if (i.readOnly && !k) i.value = ''; i.readOnly = k; if ($('#ayo')) $('#ayo').hidden = !k; }
function gPilihKeluar(fm, otomatis) {
  const el = $('#pkl'), d = FORM.pemakaian.find(x => x.id === 'BC'), v = fm.elements.BC.value.trim(); if (!el) return;
  const sah = !!v && (!!itemB(v) || (d.pilihan || []).some(x => T(x) === T(v))), l = sah ? keluarKode(v) : [], x = itemB(v);
  const boleh1 = sah && (l.length > 0 || boleh('admin')); $('#pks').disabled = !boleh1; const fin = $('.card form > .btn'); if (fin) fin.disabled = sah && !boleh1;
  if (!l.some(y => y[0] === pk.pilih)) pk.pilih = null;
  if (!pk.pilih) kunciTgl(fm, null);
  if (!sah) { el.innerHTML = ''; return; }
  if (otomatis && !pk.pilih && l.length === 1) isiDariKeluar(fm, l[0]);
  el.innerHTML = `${x ? `<dl class="rinci">${satuKode(x).slice(0, 4).map(([j, w]) => `<div><dt>${j}</dt><dd>${esc(w)}</dd></div>`).join('')}</dl>` : ''}${l.length ? `<div class="pklr" role="radiogroup" aria-label="Barang keluar">${l.map((y, i) => `<button type="button" role="radio" aria-checked="${pk.pilih === y[0]}" class="${pk.pilih === y[0] ? 'on' : ''}" data-pk="${esc(y[0])}"><i>${i + 1}</i><span><b>${num(y[3])} ${esc(x ? x[4] : '')}</b><small>${y[4] ? 'Keluar ' + tgl(y[4].slice(0, 10)) + ' ' + y[4].slice(11, 16) : 'Baris ' + y[6] + ' di sheet BARANG KELUAR'}</small>${y[5] ? `<small>${esc(y[5])}</small>` : ''}</span></button>`).join('')}</div>` : !x ? '' : `<p class="stt ${boleh('admin') ? '' : 'tolak'}">Kode pakai ini belum ada di BARANG KELUAR${boleh('admin') ? '' : ', jadi pemakaiannya belum bisa diisi'}.${tampilMenu('keluar') ? ' <button type="button" class="btn alt kecil" id="pkb">Input barang keluar</button>' : ''}</p>`}`;
  el.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { isiDariKeluar(fm, l.find(y => y[0] === b.dataset.pk)); gPilihKeluar(fm); });
  if ($('#pkb')) $('#pkb').onclick = () => { if (x) tambahKl(x[0]); buka('keluar'); };
}
/* ---- Logika berpikir ASK BLNX tanpa AI: bahasa santai dirapikan, lalu beberapa data digabung menjadi kesimpulan dan saran ---- */
const GAUL = {kritis: 'minimum', menipis: 'minimum', brp: 'berapa', brapa: 'berapa', brpa: 'berapa', stock: 'stok', stk: 'stok', stoknya: 'stok', abis: 'habis', abisnya: 'habis', abs: 'habis', gmn: 'gimana', gmna: 'gimana', gimna: 'gimana', bgmn: 'gimana', bagaimana: 'gimana', knp: 'kenapa', knapa: 'kenapa', napa: 'kenapa', mengapa: 'kenapa', yg: 'yang', dgn: 'dengan', dg: 'dengan', utk: 'untuk', tuk: 'untuk', buat: 'untuk', bln: 'bulan', thn: 'tahun', tgl: 'tanggal', hri: 'hari', skrg: 'sekarang', skg: 'sekarang', skrang: 'sekarang', kmrn: 'kemarin', kmrin: 'kemarin', kmren: 'kemarin', kalo: 'kalau', klo: 'kalau', klw: 'kalau', kl: 'kalau', trus: 'terus', trs: 'terus', blm: 'belum', blum: 'belum', belom: 'belum', sdh: 'sudah', udah: 'sudah', udh: 'sudah', dah: 'sudah', ga: 'tidak', gak: 'tidak', ngga: 'tidak', nggak: 'tidak', gk: 'tidak', tdk: 'tidak', enggak: 'tidak', engga: 'tidak', aja: 'saja', aj: 'saja', doang: 'saja', bgt: 'banget', byk: 'banyak', bnyk: 'banyak', dikit: 'sedikit', cek: 'lihat', liat: 'lihat', liatin: 'lihat', kasih: 'tampilkan', kasi: 'tampilkan', tunjukin: 'tampilkan', tampilin: 'tampilkan', cariin: 'cari', donlot: 'unduh', donlod: 'unduh', dwnload: 'unduh', downlod: 'unduh', unduhin: 'unduh', brg: 'barang', barangnya: 'barang', spt: 'sparepart', sparepat: 'sparepart', spare: 'sparepart', part: 'sparepart', hrg: 'harga', hrga: 'harga', harganya: 'harga', duit: 'biaya', ongkos: 'biaya', supplayer: 'supplier', suplaier: 'supplier', suplier: 'supplier', vendor: 'supplier', toko: 'supplier', pemakain: 'pemakaian', pakenya: 'pemakaian', pake: 'pakai', dipake: 'dipakai', kepake: 'dipakai', servis: 'service', serpis: 'service', anggaran: 'budget', bujet: 'budget', budjet: 'budget', opnam: 'opname', opnem: 'opname', telat: 'terlambat', kelewat: 'terlambat', kelewatan: 'terlambat', tolongin: 'tolong', tlg: 'tolong', plis: 'tolong', dimana: 'mana', dmn: 'mana', siapin: 'siapkan', bikinin: 'buat', beliin: 'beli', pesen: 'pesan', msh: 'masih', krn: 'karena', jg: 'juga', tp: 'tapi', sm: 'sama', dr: 'dari', sampe: 'sampai', smpe: 'sampai', nyampe: 'sampai', input: 'input', masukin: 'masukkan', masukan: 'masukkan', uplod: 'upload', aplot: 'upload', unggah: 'upload', upld: 'upload', foto2: 'foto', oil: 'oli', ongkir: 'biaya kirim', hrs: 'harus', hrus: 'harus', mesti: 'harus', kudu: 'harus', gede: 'besar', gedenya: 'besar', kecilnya: 'kecil', perhatiin: 'perhatikan', diperhatiin: 'perhatikan', diperhatikan: 'perhatikan', bandingin: 'bandingkan', dibandingin: 'bandingkan', urutin: 'urutkan', jgn: 'jangan', bs: 'bisa', bsa: 'bisa', dl: 'dulu', dlu: 'dulu', lg: 'lagi', smua: 'semua', smw: 'semua', gudangnya: 'gudang', nunggu: 'menunggu', nungguin: 'menunggu', dibeliin: 'dibeli', kebeli: 'dibeli', keluarin: 'keluarkan', catet: 'catat', catetin: 'catat', cukupnya: 'cukup', nyisa: 'sisa', kesisa: 'sisa', habisin: 'habis', nov: 'november', okt: 'oktober', des: 'desember', ags: 'agustus', agt: 'agustus', sept: 'september'};
const KATA_KUNCI = ['pemakaian', 'pembelian', 'supplier', 'service', 'budget', 'minimum', 'deadstock', 'kepatuhan', 'terlambat', 'rencana', 'purchase', 'opname', 'termurah', 'termahal', 'terbesar', 'terkecil', 'terbaru', 'terakhir', 'kategori', 'sparepart', 'bandingkan', 'rekomendasi', 'prioritas', 'ringkasan', 'berapa', 'barang', 'keluar', 'januari', 'februari', 'agustus', 'september', 'oktober', 'november', 'desember'];
/* Jumlah huruf yang berbeda; berhenti bila lewat dari batas. */
function jarak(a, b, maks) {
  if (Math.abs(a.length - b.length) > maks) return 99;
  let p = Array.from({length: b.length + 1}, (_, i) => i), pp = null;
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (pp && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], pp[j - 2] + 1); } if (Math.min(...c) > maks) return 99; pp = p; p = c; }
  return p[b.length];
}
const mirip = (k, daftar) => { const m = k.length > 7 ? 2 : k.length > 3 ? 1 : 0; if (!m || /\d/.test(k)) return ''; let h = '', n = 99; for (const x of daftar) { if (x[0] !== k[0]) continue; const d = jarak(k, x, m); if (d < n) { n = d; h = x; } } return n <= m ? h : ''; };
const rapiTanya = t => t.toLowerCase().replace(/[?!,;"()]/g, ' ').split(/\s+/).filter(Boolean).map(w => { const x = w.replace(/([a-z])\1{2,}/g, '$1').replace(/[.:]+$/, ''); if (Object.hasOwn(GAUL, x)) return GAUL[x]; const y = x.replace(/(nya|dong|lah|kah|deh|sih)$/, ''); if (y.length > 2 && Object.hasOwn(GAUL, y)) return GAUL[y]; return /^[a-z]{5,}$/.test(x) && !KATA_UMUM.has(x) && !KATA_KUNCI.includes(x) ? mirip(x, KATA_KUNCI) || x : x; }).join(' ');

const beliSemua = () => [...D.budget.baris.filter(x => x.t.slice(0, 7) < D.budget.kini), ...(D.budget.beli || [])];      // s: tgl, aset, supplier, nama, part, qty, satuan, harga, total
const butuh = () => D.budget.baris.filter(x => x.t.slice(0, 7) >= D.budget.kini);      // s: unit, aset, nama, qty, total
const jadwal = () => [...D.service.service, ...D.service.non];      // s: unit, nopol, jenis, aset, nama, part, tgl
/* Rencana yang dicatat awal bulan, seluruh kategori: tidak ikut saringan di dashboard. */
const rencanaUtuh = m => { const o = (D.budget.rencana || {})[m]; return o ? jumlahKan(Object.values(o), x => x[0]) : null; };
const persen = (a, b) => b ? Math.round((a - b) / b * 100) : 0;
const naikTurun = n => n > 0 ? `naik ${num(n)}%` : n < 0 ? `turun ${num(-n)}%` : 'sama';
const namaKe = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' dan ' + l[l.length - 1];
function hargaAkhir() { const o = new Map(); beliSemua().forEach(x => { const k = T(x.s[3]), y = o.get(k); if (typeof x.s[7] === 'number' && (!y || x.t >= y.t)) o.set(k, {t: x.t, h: x.s[7], sup: x.s[2], sat: x.s[6]}); }); return o; }
/* Yang perlu dibeli: gabungan kekurangan stok, jadwal ganti terdekat, dan harga terakhir. */
function perluBeli() {
  const h = hargaAkhir(), j = new Map(); jadwal().forEach(x => { const k = T(x.s[4]), y = j.get(k); if (!y || x.t < y.t) j.set(k, {t: x.t, u: x.s[0], n: (y ? y.n : 0) + 1}); else y.n++; });
  return D.stok.min.filter(x => x.n < 0).map(x => { const k = T(x.s[3]), a = h.get(k), b = j.get(k), kurang = -x.n, hari = b ? selisih(b.t) : 999;
    return {nama: x.s[3], kurang: kurang, sat: x.s[6], b: b, hari: hari, a: a, biaya: a ? kurang * a.h : 0, nilai: (hari < 0 ? 300 : hari <= 14 ? 200 : hari <= 45 ? 100 : 0) - Math.min(90, Math.max(-90, hari)) / 3 + Math.min(40, kurang)}; }).sort((x, y) => y.nilai - x.nilai);
}
const tabelBeli = l => ({judul: ['NAMA ITEM', 'KURANG', 'SATUAN', 'JADWAL GANTI TERDEKAT', 'NO. UNIT', 'HARGA TERAKHIR', 'SUPPLIER TERAKHIR', 'PERKIRAAN BIAYA'], baris: l.map(x => [x.nama, x.kurang, x.sat, x.b ? 'D:' + x.b.t : '-', x.b ? x.b.u : '-', x.a ? x.a.h : '', x.a ? x.a.sup : '-', x.biaya])});
const terlambat = () => D.service.service.filter(x => x.t < HARI);
const totalBulan = m => jumlahKan(beliSemua().filter(x => x.t.slice(0, 7) === m), x => x.n);
/* Stok sekarang per nama barang, dari data mana pun yang boleh dilihat akun ini. */
async function stokNama() {
  const o = new Map(), t = (n, s, sat) => { const k = T(n), y = o.get(k) || {nama: n, n: 0, sat: sat}; y.n = bulat(y.n + s); y.sat = y.sat || sat; o.set(k, y); };
  if (tampilMenu('keluar') || tampilMenu('opname') || tampilMenu('pemakaian')) { await muatBarang(); B.item.forEach(x => t(x[1], x[5], x[4])); }
  else if (tampilMenu('stok') || tampilMenu('harga')) { if (!A) pasang('acuan', await api('getAcuan', false)); A.baris.forEach(x => t(x[0], x[4], '')); }
  else return null;
  return o;
}
const kataItem = p => (p.kata || []).filter(k => k.length > 2);
/* Kata dicocokkan dari awal kata dulu ("OLI" bukan "HIDROLIK"); bila tidak ada, boleh di tengah (part number). */
const awalKata = (teks, k) => { for (let i = teks.indexOf(k); i >= 0; i = teks.indexOf(k, i + 1)) if (!i || !/[A-Z0-9]/.test(teks[i - 1]) || !/[A-Z0-9]/.test(k[0])) return true; return false; };
const cocokNama = (n, kata) => kata.length > 0 && kata.every(k => awalKata(T(n), k));
function perbaikiKata(kata, nama) { const ada = nama.map(T), kosa = new Set(ada.flatMap(n => n.split(/[^A-Z0-9]+/).filter(w => w.length > 3))); return kata.map(k => ada.some(n => n.includes(k)) ? k : (x => x ? x.toUpperCase() : k)(mirip(k, kosa))); }

/* Rencana budget berdampingan dengan realisasi pembeliannya: ringkas di layar, lengkap di Excel. */
function rencanaRealisasi(p) {
  const kini = D.budget.kini, a = p.dari ? p.dari.slice(0, 7) : kini, b = p.sampai ? p.sampai.slice(0, 7) : a, bl = [];
  for (let m = a; m <= b && m <= kini && bl.length < 24; m = geserBulan(m, 1)) bl.push(m);
  if (!bl.length) return {teks: `${namaBulan(a)} belum berjalan, jadi realisasinya belum ada. Rencananya bisa saya tampilkan bila Anda tulis "budget ${namaBulan(a)}".`, menu: 'dash'};
  const kat = {}, k = x => kat[T(x)] = kat[T(x)] || {k: x, r: 0, a: 0}, jw = D.budget.baris.filter(x => bl.includes(x.t.slice(0, 7)) && x.t.slice(0, 7) >= kini), beli = beliSemua().filter(x => bl.includes(x.t.slice(0, 7))), tanpa = [];
  const per = bl.map(m => { const c = (D.budget.rencana || {})[m]; if (c) Object.keys(c).forEach(x => k(x).r += c[x][0]); else if (m === kini) jw.forEach(x => k(x.k).r += x.n); else tanpa.push(m);
    const ra = c ? rencanaUtuh(m) : m === kini ? jumlahKan(jw, x => x.n) : null, re = jumlahKan(beli.filter(x => x.t.slice(0, 7) === m), x => x.n); return {m: m, r: ra, a: re}; });
  /* Perbandingan hanya memakai bulan yang rencananya tercatat, supaya persentasenya benar. */
  const sah = per.filter(x => x.r !== null).map(x => x.m), hitung = sah.length ? beli.filter(x => sah.includes(x.t.slice(0, 7))) : beli; hitung.forEach(x => k(x.k).a += x.n);
  const R = jumlahKan(per, x => x.r || 0), A = jumlahKan(hitung, x => x.n), semua = jumlahKan(per, x => x.a), bagi = (x, y) => y ? Math.round(x / y * 1000) / 10 : '', KJ = [D.budget.judulKategori, 'BUDGET RENCANA', 'TOTAL REALISASI', 'TOTAL SELISIH', '%'];
  const K = Object.values(kat).filter(x => x.r || x.a).sort((x, y) => Math.max(y.r, y.a) - Math.max(x.r, x.a)), bk = K.map(x => sah.length ? [x.k, Math.round(x.r), Math.round(x.a), Math.round(x.r - x.a), bagi(x.a, x.r)] : [x.k, 'Belum tercatat', Math.round(x.a), '', '']), bm = per.map(x => [namaBulan(x.m), x.r === null ? 'Belum tercatat' : Math.round(x.r), Math.round(x.a), x.r === null ? '' : Math.round(x.r - x.a), x.r === null ? '' : bagi(x.a, x.r)]);
  if (R) bk.unshift(['TOTAL', Math.round(R), Math.round(A), Math.round(R - A), bagi(A, R)]);
  const masa = bl.length > 1 ? `${namaBulan(bl[0])} sampai ${namaBulan(bl[bl.length - 1])}` : namaBulan(bl[0]), lewat = K.filter(x => x.r && x.a > x.r), luar = K.filter(x => !x.r && x.a), belum = K.filter(x => x.r && !x.a), banyak = bl.length > 1;
  return {teks: R ? `${tanpa.length ? `Realisasi pembelian ${masa} ${rp(semua)}. ` : ''}Budget ${tanpa.length ? namaKe(sah.map(namaBulan)) : masa}: rencana ${rp(R)}, realisasi ${rp(A)} (${num(bagi(A, R))}%). ${A > R ? 'Lewat ' + rp(A - R) + ' dari rencana.' : 'Masih ada ' + rp(R - A) + '.'}` : `Realisasi pembelian ${masa} ${rp(A)}. Rencana budgetnya belum tercatat.`,
    poin: [lewat.length ? `Melebihi rencana: ${namaKe(lewat.sort((x, y) => (y.a - y.r) - (x.a - x.r)).slice(0, 3).map(x => `${x.k} (${rp(x.a - x.r)})`))}` : '', R && luar.length ? `Dibeli tanpa ada di rencana: ${namaKe(luar.slice(0, 3).map(x => `${x.k} (${rp(x.a)})`))}` : '', R && belum.length ? `Belum ada pembelian: ${namaKe(belum.slice(0, 3).map(x => `${x.k} (rencana ${rp(x.r)})`))}` : '', banyak && tanpa.length ? `Rencana belum tercatat untuk ${namaKe(tanpa.map(namaBulan))}, jadi bulan itu hanya ada realisasinya` : ''].filter(Boolean),
    judul: banyak ? ['BULAN', ...KJ.slice(1)] : KJ, baris: banyak ? bm : bk, rapat: 1, nama: 'Rencana dan realisasi ' + masa, menu: 'dash', unduh: p.unduh,
    lembar: [{nama: 'Per kategori', judul: KJ, baris: bk}, {nama: 'Per bulan', judul: ['BULAN', ...KJ.slice(1)], baris: bm}, {nama: 'Rincian realisasi', judul: [D.budget.judulKategori, ...D.budget.judulBelanja], baris: beli.map(x => [x.k, ...x.s])}, ...(jw.length ? [{nama: 'Jadwal penggantian', judul: [D.budget.judulKategori, ...D.budget.judul], baris: jw.map(x => [x.k, ...x.s])}] : [])]};
}
/* Satu pertanyaan untuk beberapa data sekaligus: "pembelian dan pemakaian L-09 bulan ini". */
function pecahTanya(q, p) {
  if (p.jenis !== 'data') return null;
  const l = q.split(/ (?:dan|sama|serta|juga|plus) | & /).map(x => bacaTanya(x)).filter(x => x.data && !x.tebak), ada = new Set(l.map(x => x.data));
  if (l.length < 2 || ada.size !== l.length || ada.size > 4) return null;
  const kata = l.map(x => x.kata).find(k => k.length) || [];
  return l.map(x => ({...x, dari: x.dari || p.dari, sampai: x.sampai || p.sampai, kata: x.kata.length ? x.kata : kata, unduh: false}));
}
/* Sisa barang, barang keluar terakhir, dan pemakaian terakhir untuk satu barang atau semuanya. */
async function sisaBarang(q, p) {
  const akhir = /\b(terakhir|kapan)\b/.test(q) && /\b(keluar|pengeluaran|pemakaian|pakai|dipakai|dipasang|pasang|input|diambil)\b/.test(q), sisa = /\b(sisa|tersisa|tinggal|masih ada)\b/.test(q);
  if (!akhir && !sisa || !['keluar', 'opname', 'pemakaian'].some(tampilMenu) || /purchase order|\bpo\b|beli|belanja|km|\bhm\b|budget|opname|minimum|deadstock|service|terbesar|\bper\b|bulan|minggu|hari ini|kemarin/.test(q)) return null;
  await muatBarang();
  const buang = new Set('SISA TERSISA TINGGAL MASIH ADA KELUAR PENGELUARAN KELUARNYA INPUT INPUTNYA PAKAI PEMAKAIAN PASANG DIAMBIL GUDANG KAPAN TERAKHIR CEK COBA KALAU SAMA JUGA BARANGNYA QTY BERAPA'.split(' ')), kata = p.kata.filter(k => !buang.has(k));
  const waktu = t => tgl(t.slice(0, 10)) + (t.length > 10 && t.slice(11, 16) !== '00:00' ? ' pukul ' + t.slice(11, 16) : ''), kel = new Map(); B.keluar.forEach(x => { const i = itemB(x[1]), n = i && T(i[1]); if (!n) return; const y = kel.get(n); if (!y || x[4] >= y[4]) kel.set(n, x); });
  const pakai = B.akhir || {}, ringkasKeluar = x => x ? `${x[4] ? waktu(x[4]) : 'tanggalnya tidak tercatat'}, ${num(x[2])} ${(itemB(x[1]) || [])[4] || ''}${x[5] ? ' oleh ' + x[5] : ''}` : 'belum pernah tercatat', ringkasPakai = x => x ? `${waktu(x[0])}${x[1] ? ' di ' + x[1] : ''}, ${num(x[2])}` : 'belum pernah tercatat';
  if (!kata.length) {
    if (!akhir) return null;
    const x = [...B.keluar].filter(y => y[4]).sort((a, z) => a[4] < z[4] ? 1 : -1), n = Object.keys(pakai).sort((a, z) => pakai[a][0] < pakai[z][0] ? 1 : -1);
    return {teks: x.length ? `Barang keluar terakhir ${waktu(x[0][4])}: ${(itemB(x[0][1]) || [0, x[0][1]])[1]}, ${num(x[0][2])}${x[0][5] ? ' oleh ' + x[0][5] : ''}.` : 'Belum ada barang keluar yang tercatat dengan tanggal.', poin: n.length ? [`Pemakaian terakhir ${ringkasPakai(pakai[n[0]])}: ${n[0]}`] : [],
      judul: ['TGL KELUAR', 'NAMA SPAREPARTS', 'QTY', 'DIINPUT OLEH'], baris: x.slice(0, 20).map(y => ['D:' + y[4].slice(0, 10), (itemB(y[1]) || [0, y[1]])[1], y[2], y[5] || '-']), nama: 'Barang keluar terakhir', menu: tampilMenu('keluar') ? 'keluar' : ''};
  }
  const grup = new Map(); B.item.forEach(x => { const n = T(x[1]), g = grup.get(n) || grup.set(n, {n: x[1], s: 0, sat: x[4], k: []}).get(n); g.s = bulat(g.s + x[5]); g.k.push(x); });
  const kk = perbaikiKata(kata, [...grup.values()].map(g => g.n)), kodeP = B.item.find(x => kata.includes(T(x[0]))), l = kodeP ? [grup.get(T(kodeP[1]))] : [...grup.values()].filter(g => cocokNama([g.n, ...g.k.map(x => x[2] + ' ' + x[0])].join(' '), kk));
  if (!l.length) return {teks: `Saya tidak menemukan barang "${kata.join(' ').toLowerCase()}". Coba tulis sebagian namanya atau part number-nya.`};
  l.sort((a, z) => z.s - a.s);
  if (l.length === 1) {
    const g = l[0], ada = g.k.filter(x => x[5]);
    return {teks: `${g.n} sisa ${num(g.s)} ${g.sat}.`, poin: ['Barang keluar terakhir: ' + ringkasKeluar(kel.get(T(g.n))), 'Pemakaian terakhir: ' + ringkasPakai(pakai[T(g.n)])], ...(ada.length > 1 ? {judul: ['KODE PAKAI', 'PART NUMBER', 'SISA'], baris: ada.map(x => [x[0], x[2] || '-', x[5]]), rapat: 1} : {}), nama: 'Sisa ' + g.n.slice(0, 24), menu: tampilMenu('keluar') ? 'keluar' : ''};
  }
  const b = l.map(g => { const x = kel.get(T(g.n)), y = pakai[T(g.n)]; return [g.n, g.s, g.sat, x && x[4] ? 'D:' + x[4].slice(0, 10) : '-', y ? 'D:' + y[0] : '-']; }), semua = B.keluar.filter(x => { const i = itemB(x[1]); return i && x[4] && l.some(g => T(g.n) === T(i[1])); }).sort((a, z) => a[4] < z[4] ? 1 : -1)[0];
  return {teks: `Ada ${num(l.length)} barang yang cocok, ${num(l.filter(g => g.s > 0).length)} masih ada stoknya. Paling banyak ${l[0].n}, sisa ${num(l[0].s)} ${l[0].sat}.`, poin: semua ? [`Barang keluar terakhir: ${(itemB(semua[1]) || [])[1]}, ${ringkasKeluar(semua)}`] : [], judul: ['NAMA SPAREPARTS', 'SISA', 'SATUAN', 'BARANG KELUAR TERAKHIR', 'PEMAKAIAN TERAKHIR'], baris: b, nama: 'Sisa barang', menu: tampilMenu('keluar') ? 'keluar' : ''};
}
/* q: pertanyaan yang sudah dirapikan, p: hasil bacaTanya. null: diteruskan ke pencarian data biasa. */
/* ---- Analisis BLNX: dihitung langsung dari data yang boleh dilihat akun ini ---- */
const KAMUS = [[/dead ?stoc?k/, 'DEADSTOCK adalah barang yang masih ada stoknya tetapi sudah lama tidak dipakai, jadi uangnya diam di gudang.'], [/minimum/, 'Minimum stock adalah jumlah paling sedikit yang sebaiknya selalu ada di gudang. Bila stok di bawahnya, barang itu perlu dibeli.'], [/patuh/, 'Kepatuhan service adalah persentase penggantian yang dilakukan sesuai jadwal dibanding semua yang harus diservice pada bulan itu.'], [/opname/, 'Stock opname adalah menghitung barang fisik di gudang lalu mencocokkannya dengan stok di sistem.'], [/kode pakai/, 'KODE PAKAI adalah nomor unik tiap pembelian barang. Nomor ini yang dibaca dari barcode dan dipakai saat barang keluar dan dipasang.'], [/life ?time|umur pakai/, 'Lifetime adalah umur pakai barang dalam KM atau HM sebelum harus diganti.'], [/pemutihan|penyesuaian/, 'Pemutihan adalah menyamakan stok sistem dengan stok fisik bila ada selisih. Caranya lewat STOCK OPNAME, tab UPLOAD EXCEL.'], [/\bhm\b/, 'HM (hour meter) adalah jam kerja mesin, dipakai untuk WL dan FORKLIFT.'], [/\bkm\b/, 'KM adalah jarak tempuh kendaraan.'], [/purchase order|\bpo\b/, 'Purchase Order adalah surat pesanan pembelian yang diajukan lalu disetujui sebelum barang dibeli.'], [/draft/, 'Draft barang keluar berisi barang yang sudah discan tetapi belum ditekan Finish, jadi stoknya belum berkurang.'], [/budget/, 'Budget adalah perkiraan biaya penggantian sparepart menurut jadwalnya, dibandingkan dengan pembelian yang terjadi.']];
/* Hitungan: "15% dari 2.500.000", "12 x 350 ribu". */
function hitungan(t) {
  let s = t.toLowerCase().replace(/rp\.?/g, ' ').replace(/(\d[\d.]*(?:,\d+)?)\s*(ribu|rb|juta|jt|miliar|milyar)\b/g, (_, n, k) => ' ' + String(keAngka(n) * {ribu: 1e3, rb: 1e3, juta: 1e6, jt: 1e6, miliar: 1e9, milyar: 1e9}[k]).replace('.', ',') + ' ');
  s = s.replace(/persen/g, '%').replace(/%\s*dari/g, '% *').replace(/\b(dikali|kali|x)\b/g, '*').replace(/\b(dibagi|bagi)\b|[:÷]/g, '/').replace(/\b(ditambah|tambah)\b/g, '+').replace(/\b(dikurangi|dikurang|kurang)\b/g, '-').replace(/\b(berapa|hitung|hitungkan|tolong|coba|hasil|hasilnya|dari|sama dengan|itu|ya|adalah)\b|[?=!]/g, ' ').trim();
  if (!/^[\d.,\s+\-*/%()]+$/.test(s) || !/[+\-*/%]/.test(s) || !/\d/.test(s) || /^\d{1,4}\s*[-/]\s*\d{1,2}\s*[-/]\s*\d{1,4}$/.test(s)) return null;
  const k = s.match(/\d[\d.]*(?:,\d+)?|[+\-*/%()]/g) || []; let i = 0;
  const satu = () => { let v; if (k[i] === '(') { i++; v = jumlah(); if (k[i++] !== ')') throw 0; } else if (k[i] === '-') { i++; return -satu(); } else { v = keAngka(k[i++] || ''); if (v === null) throw 0; } while (k[i] === '%') { i++; v /= 100; } return v; };
  const kali = () => { let v = satu(); while (k[i] === '*' || k[i] === '/') { const o = k[i++], w = satu(); v = o === '*' ? v * w : v / w; } return v; };
  const jumlah = () => { let v = kali(); while (k[i] === '+' || k[i] === '-') { const o = k[i++], a = i, w = kali() * (k[i - 1] === '%' && i - a === 2 ? v : 1); v = o === '+' ? v + w : v - w; } return v; };
  try { const v = jumlah(); return i === k.length && isFinite(v) ? {teks: `Hasilnya ${num(Math.round(v * 1e4) / 1e4)}.`} : null; } catch (e) { return null; }
}
/* Seluruh riwayat pemakaian, diambil sekali lalu dipakai ulang selama 5 menit. s: tgl, unit, nopol, jenis, aset, nama, part, qty, kategori, km pasang, status */
async function riwayatPakai() {
  if (!bolehAs('pemakaian')) return null;
  const r = as.rw; if (r && r.u === usaha && r.n === saya.nama && Date.now() - r.w < 3e5) return r.b;
  const x = await api('cariPemakaian', {kata: [], dari: '', sampai: ''}); as.rw = {u: usaha, n: saya.nama, w: Date.now(), b: x.baris}; return x.baris;
}
const qtyPakai = x => typeof x.s[7] === 'number' ? x.s[7] : 1;
const masaTanya = p => !p.dari ? '' : p.dari === p.sampai ? ' tanggal ' + tgl(p.dari) : p.dari.slice(0, 7) === p.sampai.slice(0, 7) ? (p.dari.endsWith('-01') && /-3\d$/.test(p.sampai) ? ' ' + namaBulan(p.dari.slice(0, 7)) : ' ' + tgl(p.dari) + ' sampai ' + tgl(p.sampai)) : p.dari.endsWith('-01-01') ? ' tahun ' + p.dari.slice(0, 4) : ' ' + namaBulan(p.dari.slice(0, 7)) + ' sampai ' + namaBulan(p.sampai.slice(0, 7));
const dalamMasa = (b, p) => p.dari ? b.filter(x => x.t && x.t.slice(0, 10) >= p.dari && x.t.slice(0, 10) <= p.sampai) : b;
const unitTanya = (q, nama) => { const s = ' ' + T(q).replace(/\b([A-Z]) ?-?0*(\d{1,2})\b/g, (_, a, n) => a + '-' + pad(+n)) + ' ', s2 = ' ' + T(q) + ' '; return [...new Set(nama)].filter(Boolean).filter(u => s.includes(' ' + T(u) + ' ') || s2.includes(' ' + T(u) + ' ')); };
const BUKAN_ITEM = new Set('ATAS BAWAH UNTUK UNIT KECIL BESAR PANJANG PENDEK KALI LITER PCS LAMA BARU BIASA RATA RENDAH SERING JARANG AMBIL SIAPA BOROS LAPORAN MANAJER UANG KERJA JALAN HARI BULAN DEPAN LEWAT NILAI AMAN'.split(' '));
/* Kata yang benar-benar ada di nama barang; kata lain diabaikan supaya kalimat panjang tetap terbaca. */
function itemTanya(p, nama) {
  const n = [...new Set(nama.map(T))], w = (p.kata || []).filter(k => k.length > 1 && !BUKAN_ITEM.has(k) && !/^\d+$/.test(k) && !/^[A-Z]-\d+$/.test(k)); let k = w.filter(x => n.some(y => awalKata(y, x)));
  if (!k.length) k = perbaikiKata(w.filter(x => x.length > 4), nama).filter(x => n.some(y => awalKata(y, x)));
  while (k.length > 1 && !n.some(y => cocokNama(y, k))) k.pop();
  return k;
}
/* "oli" berarti OLI MESIN, bukan SEAL OLI, selama ada nama yang diawali kata itu. */
const cocokUtama = (nama, k) => { const f = k.join(' '), b = nama.map(T), a = [n => n.startsWith(f), n => n.includes(f), n => n.startsWith(k[0])].find(g => b.some(n => g(n) && cocokNama(n, k))); return n => cocokNama(n, k) && (!a || a(T(n))); };
const kelompokkan = (b, f, isi) => { const o = new Map(); b.forEach(x => { const k = f(x); if (!T(k)) return; const y = o.get(T(k)) || o.set(T(k), {k: k, n: 0, j: 0, t: '', b: []}).get(T(k)); y.n++; y.j += isi(x); if (x.t > y.t) y.t = x.t; y.b.push(x); }); return [...o.values()]; };
const GEJALA = [[/panas|overheat/, 'Mesin panas', ['Air radiator dan selangnya: kurang, bocor, atau tersumbat', 'Tali kipas kendur dan kisi radiator kotor', 'Thermostat dan water pump', 'Level dan umur oli mesin', 'Hentikan unit dulu bila jarum masuk merah. Buka tutup radiator setelah dingin'], /RADIATOR|COOLANT|THERMO|WATER PUMP|BELT|KIPAS|OLI MESIN/],
  [/asap|ngebul/, 'Asap tidak normal', ['Hitam: filter udara kotor atau semprotan injektor berlebih', 'Biru: oli ikut terbakar, cek level oli, ring piston, dan turbo', 'Putih terus-menerus: air masuk ruang bakar atau solar tidak terbakar sempurna, cek air radiator berkurang atau tidak'], /FILTER (UDARA|SOLAR)|INJEK|NOZZLE|TURBO|RING|OLI MESIN/],
  [/tekor|susah|sulit|tidak (mau |bisa )?(hidup|nyala|start)|mogok/, 'Mesin susah hidup', ['Tegangan accu dan kebersihan terminalnya', 'Dinamo starter, relay, dan sekring', 'Filter solar dan separator: tersumbat, ada air, atau masuk angin', 'Pengisian alternator bila accu sering tekor'], /ACCU|STARTER|FILTER SOLAR|SEPARATOR|ALTERNATOR|RELAY|SEKRING|FUSE/],
  [/\brem\b|blong/, 'Rem bermasalah', ['Jangan jalankan unit sebelum rem diperiksa', 'Level minyak rem dan rembesan di selang atau master rem', 'Tebal kampas rem', 'Angin palsu di saluran, perlu dibuang anginnya'], /REM/],
  [/hidrolik|hydraulic|angkat|bucket|garpu|fork/, 'Hidrolik lemah', ['Level oli hidrolik dan rembesan di selang serta seal silinder', 'Filter hidrolik tersumbat', 'Tekanan pompa dan setelan relief valve'], /HI?Y?DR|HOSE|SEAL/],
  [/transmisi|gigi|selip|tidak (mau |bisa )?(jalan|bergerak)|persneling|kopling/, 'Transmisi bermasalah', ['Level dan umur oli transmisi', 'Filter transmisi tersumbat', 'Kampas kopling aus dan tekanan oli transmisi rendah'], /TRANSMISI|KOPLING/],
  [/solar|bbm/, 'Boros solar', ['Filter udara kotor', 'Tekanan ban kurang', 'Injektor dan filter solar', 'Rembesan di saluran solar'], /FILTER (UDARA|SOLAR)|INJEK|NOZZLE|SEPARATOR/],
  [/rembes|bocor|boros oli/, 'Kebocoran', ['Bersihkan dulu, jalankan sebentar, lalu lihat titik basahnya', 'Seal, gasket, dan sambungan selang', 'Baut penutup dan drain plug', 'Catat berapa banyak oli berkurang tiap hari'], /SEAL|HOSE|GASKET|PACKING|O.?RING|OLI/],
  [/\bban\b/, 'Ban cepat aus atau bermasalah', ['Tekanan angin sesuai standar', 'Aus sebelah: cek setelan roda dan kaki-kaki', 'Muatan berlebih dan kondisi jalan kerja'], /\bBAN\b/],
  [/getar/, 'Unit bergetar', ['Karet dan baut dudukan mesin', 'Cross joint dan baut kopel', 'Bearing roda dan keseimbangan roda'], /MOUNTING|JOINT|KOPEL|BEARING/],
  [/bunyi|suara|berisik/, 'Bunyi tidak normal', ['Level dan umur oli mesin. Matikan unit bila tekanan oli turun', 'Tali kipas, tensioner, dan bearing alternator', 'Setelan klep dan injektor bila bunyinya mengikuti putaran mesin', 'Bearing roda, gardan, atau cross joint bila bunyi hanya saat jalan'], /OLI (MESIN|GARDAN)|BELT|BEARING|KLEP|JOINT|INJEK/]];
async function analisis(q, p, asli) {
  const ada = re => re.test(q), h0 = hitungan(asli || ''); if (h0) return h0;
  if (ada(/apa (itu|arti|maksud)|arti(nya)? (dari )?|maksud(nya)? (dari )?|pengertian/) && !ada(/berapa/)) { const d = KAMUS.find(x => x[0].test(q)); if (d) return {teks: d[1]}; }
  if (ada(/chat ?gpt|gemini|claude|google|internet|presiden|cuaca|berita|resep|kamu.*(pintar|robot|manusia)/)) return {teks: 'Saya menghitung langsung dari data web ini, jadi untuk stok, pembelian, service, dan unit jawabannya sesuai data. Saya tidak tersambung ke internet, jadi pertanyaan umum di luar itu belum bisa saya jawab.', contoh: 1};
  const jelas = p.data && !p.tebak;
  // lanjutan untuk tabel jawaban sebelumnya
  const L = as.tabel;
  if (L && L.baris.length && (!jelas || /^(yang |tolong |coba |itu )*(atas |di atas |itu |tadi )*(urut|jumlahkan)/.test(q) && !p.dari && p.kata.every(k => /^(ATAS|TADI|URUT\w*|JUMLAHKAN|TERMURAH|TERMAHAL)$/.test(k))) && ada(/urut|\b(total|jumlah)(kan|nya)?\b.*(itu|tadi|berapa|semua)|\b(yang )?(paling|ter)\w*\b.*\b(tadi|itu|di atas)\b/) && !unitTanya(q, [...new Set(L.baris.flat().map(String))].slice(0, 400)).length) {
    const angka = L.judul.map((_, i) => i).filter(i => L.baris.some(b => typeof b[i] === 'number')), cari = [[/harga|murah|mahal/, /HARGA|TOTAL|BIAYA|NILAI/], [/tanggal|lama|baru/, /TGL|TANGGAL|TERAKHIR/], [/stok|sisa/, /STOK|SISA/], [/qty|banyak|sedikit/, /QTY|JUMLAH|STOK|SISA/]].find(x => x[0].test(q)); let i = cari ? L.judul.findIndex((j, n) => cari[1].test(j) && (angka.includes(n) || /TGL|TANGGAL|TERAKHIR/.test(j) && cari[0].test('tanggal'))) : -1; if (i < 0 && cari && cari[1].test('HARGA')) return {teks: 'Tabel tadi tidak memuat harga. Tulis datanya, misalnya "harga filter oli".'}; if (i < 0) i = angka.filter(n => !/%/.test(L.judul[n])).pop();
    if (i !== undefined && ada(/urut|paling|ter/) && !ada(/^(total|jumlah)/)) { const naik = ada(/murah|kecil|sedikit|rendah|lama\b|terlama/), b = [...L.baris].sort((x, y) => { const c = x[i], d = y[i]; if (typeof c !== typeof d) return typeof c === 'number' ? -1 : 1; return (c < d ? -1 : c > d ? 1 : 0) * (naik ? 1 : -1); }); return {teks: `Saya urutkan menurut ${L.judul[i]}, dari yang ${/^D:/.test(b[0][i]) ? (naik ? 'terlama' : 'terbaru') : naik ? 'terkecil' : 'terbesar'}.`, judul: L.judul, baris: b, nama: L.nama, menu: L.menu}; }
    if (angka.length && ada(/total|jumlah/)) return {teks: `Dari ${num(L.baris.length)} baris tadi:`, poin: angka.filter(i => !/HARGA (SATUAN|SEBELUM|TER)|%|RATA|KM\/HM|MINIMUM/.test(L.judul[i])).map(i => { const n = jumlahKan(L.baris, b => typeof b[i] === 'number' ? b[i] : 0); return `${L.judul[i]}: ${/HARGA|TOTAL|BIAYA|NILAI/.test(L.judul[i]) && !/HM|KM|QTY|DAY/.test(L.judul[i]) ? rp(n) : num(bulat(n))}`; })};
  }
  if (tampilMenu('dash') && !D) await muat();
  const D1 = tampilMenu('dash') && D, kini = D1 ? D.budget.kini : HARI.slice(0, 7), harga = D1 ? hargaAkhir() : new Map(), biaya = x => { const h = harga.get(T(x.s[5])); return h ? h.h * qtyPakai(x) : 0; };
  const unit = unitTanya(q, [...(D1 ? jadwal().map(x => x.s[0]) : []), ...(KM ? KM.unit.map(x => x.u) : [])]);
  // gejala kerusakan
  if (ada(/\b(bunyi|suara|berisik|panas|overheat|asap|ngebul|susah|sulit|tidak (mau |bisa )?(hidup|nyala|start|jalan|bergerak)|mogok|rembes|bocor|lemah|lemot|loyo|berat|selip|getar|bergetar|blong|tekor|boros (solar|bbm|oli)|kenapa.*(rusak|mati|aus)|cepat (aus|habis))\b/) && !ada(/\b(web|stok|sisa|beli|harga|budget|berapa|patuh\w*|scan|aplikasi)\b/)) {
    const g = GEJALA.find(x => x[0].test(q)); if (g) { const R = await riwayatPakai(), u = unit, l = R && u.length ? R.filter(x => u.includes(x.s[1]) && g[3].test(T(x.s[5]))).slice(0, 8) : [];
      return {teks: `${g[1]}${u.length ? ' di ' + namaKe(u) : ''}. Yang biasanya perlu dicek dulu:`, poin: g[2], akhir: 'Ini panduan umum, pastikan lewat pemeriksaan mekanik.' + (l.length ? ` Penggantian terkait di ${namaKe(u)}:` : ''), ...(l.length ? {judul: ['TGL PASANG', 'NO. UNIT', 'NAMA SPAREPART', 'QTY', 'KM/HM PASANG'], baris: l.map(x => [x.s[0], x.s[1], x.s[5], x.s[7], x.s[9]]), nama: 'Penggantian ' + u.join(' '), menu: 'dash'} : {})}; }
  }
  if (bolehAs('kmhm') && ada(/(berapa|daftar|apa saja|apa aja).*\bunit\b|\bunit\b.*(berapa|apa saja|aktif)/) && !unit.length && p.kata.every(k => /^(AKTIF|JUMLAH|DAFTAR|TERDAFTAR|PUNYA)$/.test(k)) && !ada(/belum|butuh|lewat|service|ganti|beli/)) { await ambilKM(); return {teks: `Ada ${num(KM.unit.length)} unit aktif: ${namaKe(KM.unit.map(x => x.u))}.`, menu: 'harian'}; }
  // laporan
  if (D1 && ada(/\blaporan\b|untuk (atasan|manajer|manager|bos|direktur|pimpinan|meeting|rapat)/) && !p.kata.some(k => !/^(MANAJER|MANAGER|ATASAN|BOS|DIREKTUR|PIMPINAN|MEETING|RAPAT|BIKIN|LAPORAN|RESUME|SINGKAT)$/.test(k)) && !jelas) return laporanSingkat(p);
  if (D1 && ada(/(kerja|lakukan|selesai|urus|tangan)\w*.*(hari ini|dulu|sekarang)|(harus|perlu) (saya |aku |kita )?(di)?(kerja|lakukan|urus)/) && !jelas) return otak('ringkasan', bacaTanya('ringkasan'));
  // purchase order yang menunggu
  if (bolehAs('po') && p.data === 'po' && ada(/belum|menunggu|pending|\bacc\b|approv|setuju|ditolak/) && !p.kata.filter(k => !/^(ACC|PENDING|APPROVE|APPROVAL|APPROVED|DITOLAK|DISETUJUI)$/.test(k)).length) {
    if (!po.daftar) await muatDaftar(); const s = ada(/ditolak/) ? 'DITOLAK' : ada(/belum|menunggu|pending/) ? 'MENUNGGU' : 'DISETUJUI', l = dalamMasa(po.daftar.map(x => ({t: String(x.tgl).slice(0, 10), x: x})), p).map(x => x.x).filter(x => x.status === s), kt = {MENUNGGU: 'menunggu approval', DITOLAK: 'ditolak', DISETUJUI: 'sudah disetujui'}[s];
    return l.length ? {teks: `${num(l.length)} Purchase Order ${kt}${masaTanya(p)}, total ${rp(jumlahKan(l, x => x.total))}.`, judul: JPO, baris: barisPO(l), nama: 'PO ' + kt, menu: s === 'MENUNGGU' && tampilMenu('approval') ? 'approval' : 'pembelian'} : {teks: `Tidak ada Purchase Order yang ${kt}${masaTanya(p)}.`, menu: 'pembelian'};
  }
  // kepatuhan
  if (D1 && p.data === 'kepatuhan' && !p.kata.filter(k => !/^(RENDAH|TINGGI|JELEK|TURUN|BAGUS|PERSEN|TREN|GRAFIK|HISTORI|HISTORIS)$/.test(k)).length) {
    const R = D.kepatuhan.riwayat || {}, bl = [...Object.keys(R).sort(), D.kepatuhan.bulan], isi = m => m === D.kepatuhan.bulan ? D.kepatuhan.baris : R[m] || [], pr = m => persenPatuh(isi(m)), m = p.dari && bl.includes(p.dari.slice(0, 7)) ? p.dari.slice(0, 7) : D.kepatuhan.bulan, b = isi(m), nok = b.filter(x => !x.ok), sb = bl[bl.indexOf(m) - 1];
    if (p.dari && !bl.includes(p.dari.slice(0, 7))) return {teks: `Kepatuhan service ${namaBulan(p.dari.slice(0, 7))} tidak tersedia. Yang ada ${namaBulan(bl[0])} sampai ${namaBulan(bl[bl.length - 1])}.`};
    const tren = {judul: ['BULAN', 'HARUS DISERVICE', 'REALISASI', 'KEPATUHAN (%)'], baris: [...bl].reverse().map(x => [namaBulan(x), isi(x).length, isi(x).filter(y => y.ok).length, pr(x)]), rapat: 1};
    const u = kelompokkan(nok, x => x.s[0], () => 1).sort((x, y) => y.n - x.n), it = kelompokkan(nok, x => x.s[3], () => 1).sort((x, y) => y.n - x.n), sebut = l => namaKe(l.slice(0, 3).map(x => `${x.k} (${num(x.n)})`));
    return {teks: `Kepatuhan service ${namaBulan(m)} ${num(pr(m))}%: ${num(b.length - nok.length)} dari ${num(b.length)} sudah direalisasi.${sb && isi(sb).length ? ` ${namaBulan(sb)} ${num(pr(sb))}%.` : ''}`, poin: nok.length ? [`Belum direalisasi terbanyak di unit ${sebut(u)}`, `Barang yang paling banyak terlewat: ${sebut(it)}`] : [], ...(ada(/tren|per bulan|grafik|histori|tiap bulan|kenapa/) || !nok.length ? tren : {judul: D.kepatuhan.judul, baris: nok.map(x => x.s)}), nama: 'Kepatuhan ' + namaBulan(m), menu: 'dash', unduh: p.unduh};
  }
  // KM/HM
  if (bolehAs('kmhm') && ada(/\b(km|hm|kilometer|hour meter|jam kerja|jalan|beroperasi)\b/) && !ada(/rencana|barang|service|ganti/)) {
    await ambilKM(); const U = unitTanya(q, KM.unit.map(x => x.u)), pd = p.dari && p.dari <= HARI ? p : {dari: new Date(Date.parse(HARI) - 30 * 864e5).toISOString().slice(0, 10), sampai: HARI}, ms = p.dari ? masaTanya(p) : ' 30 hari terakhir';
    if (ada(/belum|lupa/) && ada(/input|isi|update/)) { const t = p.dari && p.dari === p.sampai ? p.dari : HARI, k = KM.unit.filter(x => !KM.data.some(d => d[0] === t && T(d[1]) === T(x.u))); return {teks: k.length ? `${num(k.length)} dari ${num(KM.unit.length)} unit belum diisi KM/HM-nya tanggal ${tgl(t)}: ${namaKe(k.map(x => x.u))}.` : `Semua unit sudah diisi tanggal ${tgl(t)}.`, menu: 'harian'}; }
    if (U.length && ada(/sekarang|terakhir|berapa|posisi|saat ini/) && !p.dari) return {teks: U.map(u => { const x = KM.unit.find(y => y.u === u), l = milik(u).slice(-1)[0]; return l ? `${u}: ${num(l[2])} ${x.satuan}, diisi ${tgl(l[0])}.` : typeof x.aktual === 'number' ? `${u}: ${num(x.aktual)} ${x.satuan}. Belum ada isian harian.` : `${u}: belum ada data.`; }).join('\n'), menu: 'harian'};
    if (ada(/jarang|sering|paling|rata|banyak|sedikit|diam|nganggur|tidak jalan/)) {
      const l = KM.unit.filter(x => !U.length || U.includes(x.u)).map(x => { const d = pakaiUnit(x.u).filter(y => y.p !== null && y.t >= pd.dari && y.t <= pd.sampai), n = jumlahKan(d, y => y.p); return {u: x.u, s: x.satuan, n: bulat(n), h: d.filter(y => y.p > 0).length, d: d.length}; }), isi = l.filter(x => x.d), naik = ada(/jarang|sedikit|diam|nganggur|tidak jalan/); isi.sort((x, y) => naik ? x.h - y.h || x.n - y.n : y.h - x.h || y.n - x.n);
      if (!isi.length) return {teks: `Isian KM/HM${ms} belum cukup untuk dibandingkan. Minimal dua tanggal per unit.`, menu: 'harian'};
      return {teks: `${naik ? 'Paling jarang jalan' : 'Paling sering jalan'}${ms}: ${isi[0].u}, ${num(isi[0].h)} hari dengan total ${num(isi[0].n)} ${isi[0].s}.`, judul: ['NO. UNIT', 'SATUAN', 'KM/HM', 'HARI JALAN', 'RATA-RATA PER HARI JALAN'], baris: isi.map(x => [x.u, x.s, x.n, x.h, x.h ? bulat(x.n / x.h) : 0]), nama: 'Aktivitas unit', menu: 'harian'};
    }
  }
  // barang keluar: siapa
  if (tampilMenu('keluar') && ada(/\bsiapa\b/) && ada(/ambil|keluar|input|bawa|minta|pakai/)) {
    await muatBarang(); const k = itemTanya(p, B.item.map(x => x[1])), l = dalamMasa(B.keluar.map(x => ({t: x[4], x: x, i: itemB(x[1])})), p).filter(x => x.i && x.x[5] && (!k.length || cocokNama(x.i[1], k))).sort((a, z) => a.t < z.t ? 1 : -1);
    if (!l.length) return {teks: `Belum ada barang keluar${k.length ? ' ' + k.join(' ') : ''}${masaTanya(p)} yang nama penginputnya tercatat.`, menu: 'keluar'};
    return {teks: `Terakhir ${l[0].i[1]}, ${num(l[0].x[2])} ${l[0].i[4]}, diinput ${l[0].x[5]} pada ${tgl(l[0].t.slice(0, 10))} ${l[0].t.slice(11, 16)}.`, ...(l.length > 1 ? {judul: ['TGL KELUAR', 'NAMA SPAREPARTS', 'QTY', 'DIINPUT OLEH', 'GUDANG'], baris: l.map(x => ['D:' + x.t.slice(0, 10), x.i[1], x.x[2], x.x[5], x.x[7] || '-'])} : {}), nama: 'Barang keluar', menu: 'keluar'};
  }
  // nilai stok
  if ((D1 || ['stok', 'harga'].some(tampilMenu)) && ada(/(nilai|rupiah|uang|harga)\w*\b.*\bstok|\bstok\b.*(nilai|rupiah|senilai|jadi uang)|aset gudang/) && !ada(/dead|minimum/) && !p.kata.filter(k => !/^(NILAI|RUPIAH|UANG|SENILAI|ASET|JADI)$/.test(k)).length) {
    if (!A && ['stok', 'harga'].some(tampilMenu)) pasang('acuan', await api('getAcuan', false)); const pr = new Map(harga); if (A && ['stok', 'harga'].some(tampilMenu)) A.baris.forEach(x => { const k = T(x[0]); if (!pr.has(k) && typeof x[3] === 'number') pr.set(k, {h: x[3]}); });
    const s = await stokNama(); if (s) { const l = [...s.values()].filter(x => x.n > 0).map(x => { const h = pr.get(T(x.nama)); return [x.nama, x.n, x.sat || '-', h ? h.h : '', h ? Math.round(h.h * x.n) : '']; }).sort((a, z) => (z[4] || 0) - (a[4] || 0)), t = jumlahKan(l, x => x[4] || 0), tp = l.filter(x => x[4] === '').length;
      return {teks: `Perkiraan nilai stok sekarang ${rp(t)}, dari ${num(l.length)} nama barang, dihitung dengan harga beli terakhir.`, poin: [`Terbesar: ${namaKe(l.slice(0, 3).map(x => `${x[0]} (${rp(x[4] || 0)})`))}`, ...(tp ? [`${num(tp)} barang tidak punya harga, jadi belum ikut dihitung`] : [])], judul: ['NAMA ITEM', 'STOK', 'SATUAN', 'HARGA TERAKHIR', 'NILAI'], baris: l, nama: 'Nilai stok', menu: tampilMenu('stok') ? 'stok' : ''}; }
  }
  // sudah dibeli tetapi belum dipakai
  if (['keluar', 'opname', 'pemakaian'].some(tampilMenu) && ada(/beli.*(belum|tidak).*(pakai|keluar)/)) {
    await muatBarang(); const k = itemTanya(p, B.item.map(x => x[1])), l = B.item.filter(x => x[5] > 0 && x[6] && (!p.dari || x[6] >= p.dari && x[6] <= p.sampai) && (!k.length || cocokNama(x[1], k))).sort((a, z) => a[6] < z[6] ? 1 : -1);
    return l.length ? {teks: `${num(l.length)} pembelian${masaTanya(p)} masih ada sisanya di gudang.`, judul: ['TGL PURCHASE', 'NAMA SPAREPARTS', 'PART NUMBER', 'KODE PAKAI', 'SISA', 'SATUAN'], baris: l.map(x => ['D:' + x[6], x[1], x[2] || '-', x[0], x[5], x[4]]), nama: 'Belum terpakai', menu: tampilMenu('opname') ? 'opname' : ''} : {teks: `Semua pembelian${masaTanya(p)} sudah terpakai.`};
  }
  // jarang atau tidak pernah dipakai
  if (['keluar', 'opname', 'pemakaian'].some(tampilMenu) && ada(/(tidak pernah|belum pernah|jarang|tidak)( \w+)? ?(ke|di|ter)?(pakai|pakek|ganti|laku|gerak)/) && !unit.length) {
    await muatBarang(); const s = new Map(); B.item.forEach(x => { if (x[5] > 0) { const y = s.get(T(x[1])) || s.set(T(x[1]), {n: x[1], j: 0, sat: x[4]}).get(T(x[1])); y.j = bulat(y.j + x[5]); } }); const ak = B.akhir || {}, tdk = ada(/pernah/), l = [...s.values()].map(x => { const a = ak[T(x.n)], h = harga.get(T(x.n)); return {x: x, t: a ? a[0] : '', v: h ? Math.round(h.h * x.j) : ''}; }).filter(x => !tdk || !x.t).sort((a, z) => a.t < z.t ? -1 : a.t > z.t ? 1 : (z.v || 0) - (a.v || 0)), nol = l.filter(x => !x.t);
    return l.length ? {teks: `${num(nol.length)} barang masih ada stoknya tetapi belum pernah tercatat dipakai${D1 && nol.length ? `, senilai sekitar ${rp(jumlahKan(nol, x => x.v || 0))}` : ''}.`, judul: ['NAMA SPAREPARTS', 'STOK', 'SATUAN', 'TERAKHIR DIPAKAI', 'NILAI'], baris: l.map(x => [x.x.n, x.x.j, x.x.sat, x.t ? 'D:' + x.t : 'Belum pernah', x.v]), nama: 'Jarang dipakai', menu: 'dash'} : {teks: 'Semua barang yang ada stoknya pernah dipakai.'};
  }
  // prediksi pengeluaran
  if (D1 && ada(/prediksi|estimasi|proyeksi|perkiraan|kira-?kira|ramal|butuh (dana|uang|biaya)/) && ada(/belanja|pembelian|beli|budget|biaya|pengeluaran|uang|dana/) && !itemTanya(p, [...harga.keys()]).length && !unit.length) {
    const m = p.dari && p.dari.slice(0, 7) >= kini ? p.dari.slice(0, 7) : geserBulan(kini, 1), b = butuh().filter(x => x.t.slice(0, 7) === m), j = jumlahKan(b, x => x.n), bl = Array.from({length: 6}, (_, i) => geserBulan(kini, i - 6)), r = jumlahKan(bl, totalBulan) / 6, k = kelompokkan(b, x => x.k, x => x.n).sort((x, y) => y.j - x.j);
    return {teks: `Perkiraan ${namaBulan(m)}: ${rp(Math.max(j, r))}.`, poin: [`Menurut jadwal penggantian ${rp(j)} untuk ${num(b.length)} item`, `Rata-rata pembelian 6 bulan terakhir ${rp(r)} per bulan`, k.length ? `Terbesar: ${namaKe(k.slice(0, 3).map(x => `${x.k} (${rp(x.j)})`))}` : ''].filter(Boolean), akhir: 'Saya memakai angka yang lebih tinggi dari keduanya.', ...(b.length ? {judul: D.budget.judul, baris: [...b].sort((x, y) => y.n - x.n).map(x => x.s)} : {}), nama: 'Perkiraan ' + namaBulan(m), menu: 'dash', unduh: p.unduh};
  }
  // pembelian: item, supplier, kategori
  if (D1) {
    const S = beliSemua(), k = itemTanya(p, S.map(x => x.s[3])), ck = k.length ? cocokUtama(S.map(x => x.s[3]), k) : null, punya = ck ? S.filter(x => ck(x.s[3])) : S, jm = (asli || '').toLowerCase().match(/\b(\d[\d.]*(?:,\d+)?)\s*(liter|ltr|l|pcs|buah|biji|unit|set|meter|mtr|botol|galon|drum|kg)?\b/);
    if (k.length && jm && !unit.length && !p.dari && keAngka(jm[1]) > 0 && ada(/beli|pesan|butuh|perlu|harga|biaya/) && ada(/berapa|habis|total|hitung/) && !p.kata.some(x => /\d/.test(x) && x !== T(jm[1]) && !/^\d+(LITER|LTR|L|PCS)$/.test(x))) {
      const n = keAngka(jm[1]), l = [...new Set(punya.map(x => T(x.s[3])))].map(x => [x, harga.get(x)]).filter(x => x[1]);
      if (l.length) return {teks: l.length === 1 ? `${num(n)} ${l[0][1].sat || ''} ${l[0][0]} sekitar ${rp(n * l[0][1].h)}, dengan harga terakhir ${rp(l[0][1].h)} dari ${l[0][1].sup} (${tgl(l[0][1].t)}). Belum termasuk PPN.` : `Ada ${num(l.length)} barang yang cocok. Perkiraan untuk QTY ${num(n)}, belum termasuk PPN:`, ...(l.length > 1 ? {judul: ['NAMA ITEM', 'HARGA TERAKHIR', 'SUPPLIER TERAKHIR', 'PERKIRAAN BIAYA'], baris: l.map(x => [x[0], x[1].h, x[1].sup, Math.round(n * x[1].h)])} : {}), nama: 'Perkiraan biaya', menu: 'dash'};
    }
    if (k.length && ada(/supplier|beli.*\b(mana|siapa)\b|langganan/) && !ada(/murah|mahal|harga|naik|turun/)) {
      const l = kelompokkan(dalamMasa(punya, p), x => x.s[2], x => x.n).sort((x, y) => y.n - x.n || (x.t < y.t ? 1 : -1)); if (l.length) return {teks: `${k.join(' ')} paling sering dibeli dari ${l[0].k}, ${num(l[0].n)} kali, terakhir ${tgl(l[0].t)}.`, judul: ['SUPPLIER', 'BERAPA KALI', 'TERAKHIR', 'HARGA TERAKHIR', 'TOTAL BELI'], baris: l.map(x => [x.k, x.n, 'D:' + x.t, x.b.reduce((a, y) => y.t >= a.t ? y : a).s[7], Math.round(x.j)]), nama: 'Supplier ' + k.join(' '), menu: 'dash'};
    }
    if (k.length && !unit.length && ada(/(terakhir|kapan).*\b(di)?beli|\bbeli\w*\b.*(terakhir|kapan)/) && !p.dari) { const b = [...punya].sort((a, z) => a.t < z.t ? 1 : -1), a = b[0]; if (a) return {teks: `${a.s[3]} terakhir dibeli ${tgl(a.t)} dari ${a.s[2]}, ${typeof a.s[5] === 'number' ? num(a.s[5]) + ' ' + (a.s[6] || '') : ''} seharga ${rp(a.s[7])} per satuan.`, judul: ['TGL PURCHASE', 'NAMA ITEM', 'SUPPLIER', 'QTY BELI', 'SATUAN', 'HARGA SATUAN'], baris: b.map(x => [x.s[0], x.s[3], x.s[2], x.s[5], x.s[6], x.s[7]]), nama: 'Pembelian ' + k.join(' '), menu: 'dash'}; }
    if (!unit.length && (k.length || ada(/harga/) && ada(/barang|item|apa/)) && ada(/naik|turun|perubahan harga|tren harga/) && !ada(/budget|total|belanja/)) {
      const l = kelompokkan(k.length ? punya : dalamMasa(S, p.dari ? p : {dari: geserBulan(kini, -11) + '-01', sampai: '9999'}), x => x.s[3], () => 1).map(x => { const b = x.b.filter(y => typeof y.s[7] === 'number').sort((a, z) => a.t < z.t ? 1 : -1); return b.length > 1 ? [x.k, b[1].s[7], b[0].s[7], persen(b[0].s[7], b[1].s[7]), 'D:' + b[0].t, b[0].s[2]] : null; }).filter(x => x && x[3] !== null && (k.length || (ada(/turun/) ? x[3] < 0 : x[3] > 0))).sort((a, z) => Math.abs(z[3]) - Math.abs(a[3]));
      if (l.length) return {teks: `Dibanding pembelian sebelumnya: ${namaKe(l.slice(0, 4).map(x => `${x[0]} ${naikTurun(x[3])}`))}.`, judul: ['NAMA ITEM', 'HARGA SEBELUMNYA', 'HARGA TERAKHIR', 'PERUBAHAN (%)', 'TGL TERAKHIR', 'SUPPLIER TERAKHIR'], baris: l, nama: 'Perubahan harga ' + k.join(' '), menu: 'dash'};
    }
    const g = /supplier/.test(q) ? 'supplier' : /kategori/.test(q) ? 'kategori' : /barang|item|sparepart/.test(q) ? 'item' : '';
    if (g && !k.length && !unit.length && ada(/\btop\b|paling|ter(besar|banyak|mahal|kecil|sering)/) && (g !== 'item' || ada(/beli|belanja|uang|biaya|pengeluaran|mahal/)) && !ada(/dipakai|pemakaian|stok|deadstock|budget|rencana|minimum/)) {
      const pd = p.dari ? p : {dari: kini.slice(0, 4) + '-01-01', sampai: kini.slice(0, 4) + '-12-31'}, b = dalamMasa(S, pd), sering = ada(/sering/), l = kelompokkan(b, x => g === 'supplier' ? x.s[2] : g === 'kategori' ? x.k : x.s[3], x => x.n).sort((x, y) => (sering ? y.n - x.n : y.j - x.j) * (ada(/terkecil/) ? -1 : 1)), t = jumlahKan(b, x => x.n), J = {supplier: 'SUPPLIER', kategori: D.budget.judulKategori, item: 'NAMA ITEM'}[g];
      if (l.length) return {teks: `Pembelian${masaTanya(pd)} total ${rp(t)}. ${ada(/terkecil/) ? 'Terkecil' : 'Teratas'}: ${l[0].k}, ${rp(l[0].j)} (${num(Math.round(l[0].j / t * 1000) / 10)}%).`, judul: [J, 'JUMLAH PEMBELIAN', 'TOTAL BELI', '%'], baris: (p.batas ? l.slice(0, p.batas) : l).map(x => [x.k, x.n, Math.round(x.j), Math.round(x.j / t * 1000) / 10]), nama: 'Pembelian per ' + g, menu: 'dash', unduh: p.unduh};
    }
  }
  // riwayat pemakaian
  if (!bolehAs('pemakaian') || !ada(/pakai|makai|ganti|pasang|boros|irit|hemat|biaya|unit|rusak|sampai kapan|berapa lama|bertahan|riwayat|terakhir|kapan|service/) && unit.length < 2 || ada(/purchase order|\bpo\b|opname|budget|kepatuhan/)) return null;
  if (ada(/bulan (ini|lalu)|januari|februari|maret|april|\bmei\b|juni|juli|agustus|september|oktober|november|desember/) && ada(/boros|hemat/) && !ada(/unit|barang|kategori/)) return null;
  const R = await riwayatPakai(); if (!R) return null;
  const UR = unitTanya(q, R.map(x => x.s[1]).concat(unit)), k = itemTanya(p, R.map(x => x.s[5]).concat(D1 ? jadwal().map(x => x.s[4]) : [])), ck = k.length ? cocokUtama(R.map(x => x.s[5]), k) : () => true, pas = R.filter(x => (!UR.length || UR.includes(x.s[1])) && ck(x.s[5])), JP = ['TGL PASANG', 'NO. UNIT', 'NAMA SPAREPART', 'PART NUMBER/NO SERI', 'QTY', 'KM/HM PASANG'], bp = l => l.map(x => [x.s[0], x.s[1], x.s[5], x.s[6], x.s[7], x.s[9]]);
  // biaya sparepart unit tertentu, atau perbandingan beberapa unit
  if (UR.length && (ada(/biaya|pengeluaran|\buang\b|habis berapa/) || UR.length > 1 && ada(/banding|dibanding|\bvs\b|lebih/)) && !ada(/budget|butuh|rencana|depan/)) {
    const pd = p.dari ? p : {dari: geserBulan(kini, -11) + '-01', sampai: kini + '-31'}, ms = p.dari ? masaTanya(p) : ' 12 bulan terakhir', b = dalamMasa(pas, pd), l = UR.map(u => ({u: u, b: b.filter(x => x.s[1] === u)})).map(x => ({...x, j: jumlahKan(x.b, biaya)})).sort((x, y) => y.j - x.j), it = kelompokkan(b, x => x.s[5], biaya).sort((x, y) => y.j - x.j), jd = D1 ? terlambat() : [];
    return {teks: l.map(x => `${x.u}${ms}: ${D1 ? rp(x.j) + ' dari ' : ''}${num(x.b.length)} penggantian.`).join('\n'), poin: UR.length > 1 && D1 ? [l[1].j ? `${l[0].u} lebih besar ${rp(l[0].j - l[1].j)} dari ${l[1].u}` : '', `Service lewat jadwal: ${l.map(x => `${x.u} ${num(jd.filter(y => y.s[0] === x.u).length)}`).join(', ')}`].filter(Boolean) : [], judul: ['NAMA SPAREPART', ...(UR.length > 1 ? l.map(x => 'BIAYA ' + x.u) : ['BERAPA KALI', 'QTY DIPAKAI', 'PERKIRAAN BIAYA'])], baris: it.map(x => [x.k, ...(UR.length > 1 ? l.map(y => Math.round(jumlahKan(x.b.filter(z => z.s[1] === y.u), biaya))) : [x.n, bulat(jumlahKan(x.b, qtyPakai)), Math.round(x.j)])]), akhir: 'Biaya dihitung dari QTY dikali harga beli terakhir.', nama: 'Biaya ' + UR.join(' '), menu: 'dash', unduh: p.unduh};
  }
  if ((UR.length || k.length) && ada(/berapa (kali|x)\b/)) { const b = dalamMasa(pas, p); return {teks: `${k.length ? k.join(' ') : 'Sparepart'}${UR.length ? ' di ' + namaKe(UR) : ''} diganti ${num(b.length)} kali${masaTanya(p)}${b.length ? `, terakhir ${tgl(b[0].t)}` : ''}.`, ...(b.length ? {judul: JP, baris: bp(b)} : {}), nama: 'Riwayat penggantian', menu: 'dash', unduh: p.unduh}; }
  // unit paling boros
  if (!UR.length && ada(/\bunit\b/) && ada(/boros|irit|hemat|(paling|ter)\w*.*(biaya|mahal|banyak|sering|rusak|ganti)|(biaya|ganti|rusak).*(paling|ter(besar|banyak|kecil))|biaya.*(per|tiap|setiap|semua) unit/) && !k.length) {
    const pd = p.dari ? p : {dari: geserBulan(kini, -11) + '-01', sampai: kini + '-31'}, l = kelompokkan(dalamMasa(R, pd), x => x.s[1], biaya), uang = D1 && l.some(x => x.j), kecil = ada(/irit|hemat|terkecil|sedikit/); if (!l.length) return {teks: `Belum ada pemakaian${masaTanya(pd)}.`};
    l.sort((x, y) => (uang ? y.j - x.j : y.n - x.n) * (kecil ? -1 : 1)); const a = l[0], bs = kelompokkan(a.b, x => x.s[5], biaya).sort((x, y) => y.j - x.j || y.n - x.n);
    return {teks: `${kecil ? 'Paling irit' : ada(/boros/) ? 'Paling boros' : 'Paling besar'}${p.dari ? masaTanya(p) : ' 12 bulan terakhir'}: ${a.k}, ${uang ? 'perkiraan biaya sparepart ' + rp(a.j) + ' dari ' : ''}${num(a.n)} penggantian.`, poin: [`Terbesar di ${a.k}: ${namaKe(bs.slice(0, 3).map(x => x.k + (x.j ? ` (${rp(x.j)})` : '')))}`], judul: ['NO. UNIT', 'JUMLAH PENGGANTIAN', ...(uang ? ['PERKIRAAN BIAYA'] : [])], baris: l.map(x => [x.k, x.n, ...(uang ? [Math.round(x.j)] : [])]), rapat: 1, akhir: uang ? 'Biaya dihitung dari QTY dikali harga beli terakhir.' : '', nama: 'Biaya per unit', menu: 'dash'};
  }
  // barang ini dipakai unit apa
  if (k.length && !UR.length && ada(/unit (apa|mana)|(untuk|di) unit|unit.*(pakai|cocok)|(pakai|pasang)\w* di\s?mana|cocok/)) {
    const l = kelompokkan(dalamMasa(pas, p), x => x.s[1], qtyPakai).sort((x, y) => y.n - x.n); if (l.length) return {teks: `${k.join(' ')} pernah dipasang di ${num(l.length)} unit: ${namaKe(l.slice(0, 8).map(x => x.k))}.`, judul: ['NO. UNIT', 'BERAPA KALI', 'QTY DIPAKAI', 'TERAKHIR'], baris: l.map(x => [x.k, x.n, bulat(x.j), 'D:' + x.t]), nama: 'Pemakaian ' + k.join(' '), menu: tampilMenu('pemakaian') ? 'pemakaian' : 'dash'};
    if (!p.dari) return {teks: `${k.join(' ')} belum pernah tercatat dipasang di unit mana pun.`};
  }
  // rata-rata, dan cukup sampai kapan
  if (k.length && ada(/rata|per bulan|sebulan|sampai kapan|berapa lama lagi|bertahan|berapa bulan/) && !ada(/beli|belanja|harga|sudah berapa/)) {
    const bl = Array.from({length: 12}, (_, i) => geserBulan(HARI.slice(0, 7), i - 12)), per = bl.map(m => bulat(jumlahKan(pas.filter(x => x.t.slice(0, 7) === m), qtyPakai))), r = jumlahKan(per, x => x) / 12, nm = [...new Set(pas.map(x => x.s[5]))]; if (!pas.length) return null;
    const s = ada(/rata|per bulan|sebulan/) && !ada(/sampai|bertahan|lama/) ? null : await stokNama(), st0 = s ? jumlahKan([...s.values()].filter(x => ck(x.nama)), x => Math.max(0, x.n)) : null, lm = r && st0 !== null ? st0 / r : null, jd = D1 ? jadwal().filter(x => ck(x.s[4]) && x.t >= HARI).sort((a, z) => a.t < z.t ? -1 : 1)[0] : null;
    return {teks: st0 !== null ? (lm === null ? `${k.join(' ')}: stok ${num(st0)}, tetapi tidak ada pemakaian dalam 12 bulan terakhir.` : `${k.join(' ')}: stok ${num(st0)} cukup untuk sekitar ${lm < 1 ? num(Math.max(0, Math.round(lm * 30))) + ' hari' : num(Math.round(lm * 10) / 10) + ' bulan'}, kira-kira sampai ${tgl(new Date(Date.parse(HARI) + lm * 30.4 * 864e5).toISOString().slice(0, 10))}.`) : `Rata-rata pemakaian ${k.join(' ')} ${num(Math.round(r * 10) / 10)} per bulan dalam 12 bulan terakhir${UR.length ? ' di ' + namaKe(UR) : ''}.`, poin: [st0 !== null ? `Rata-rata pemakaian ${num(Math.round(r * 10) / 10)} per bulan` : `Total setahun ${num(jumlahKan(per, x => x))}`, jd ? `Jadwal ganti terdekat ${jd.s[0]} tanggal ${tgl(jd.t)}` : '', nm.length > 1 ? `Gabungan dari ${namaKe(nm.slice(0, 5))}${nm.length > 5 ? ' dan lainnya' : ''}` : ''].filter(Boolean), judul: ['BULAN', 'QTY DIPAKAI'], baris: bl.map((m, i) => [namaBulan(m), per[i]]), rapat: 1, nama: 'Pemakaian ' + k.join(' '), menu: 'dash'};
  }
  // satu unit: kapan terakhir dan kapan lagi
  if (UR.length && ada(/kapan|terakhir|lagi|berapa lama|sudah lama|jadwal|riwayat|ganti|berapa hari/) && !ada(/lewat|terlambat|\b(km|hm)\b/)) {
    const j = D1 ? jadwal().filter(x => UR.includes(x.s[0]) && ck(x.s[4])).sort((a, z) => a.t < z.t ? -1 : 1) : [], a = pas[0], poin = [], n = a ? selisih(a.t) : 0; if (!a && !j.length) return k.length ? {teks: `Belum ada catatan ${k.join(' ')} di ${namaKe(UR)}.`} : null;
    const dulu = kelompokkan(j, x => x.s[4], () => 1).map(x => x.b[0]);
    if (k.length || ada(/riwayat|terakhir/)) { if (dulu.length) poin.push(...dulu.slice(0, 4).map(x => `${x.s[4]}: ${x.t < HARI ? 'seharusnya sudah diganti sejak' : 'jadwal berikutnya'} ${tgl(x.t)}`));
      const lg = ada(/lagi|berikut|jadwal/) && dulu[0] ? `${dulu[0].s[4]} di ${dulu[0].s[0]} ${dulu[0].t < HARI ? 'seharusnya sudah diganti sejak' : 'dijadwalkan diganti'} ${tgl(dulu[0].t)}. ` : ''; if (lg) poin.shift();
      return {teks: lg + (a ? `${a.s[5]} di ${a.s[1]} terakhir diganti ${tgl(a.t)}, ${num(Math.abs(n))} hari yang lalu${typeof a.s[9] === 'number' ? ` pada ${num(a.s[9])} KM/HM` : ''}.` : `Belum ada catatan penggantian ${k.join(' ')} di ${namaKe(UR)}.`), poin: poin, ...(pas.length > 1 ? {judul: JP, baris: bp(dalamMasa(pas, p).length ? dalamMasa(pas, p) : pas)} : {}), nama: 'Riwayat ' + UR[0], menu: 'dash', unduh: p.unduh}; }
  }
  // paling sering dipakai
  if (ada(/sering|paling banyak|terbanyak|(paling|ter)\w* rusak/) && ada(/pakai|makai|ganti|pasang|rusak/) && !k.length) {
    const b = dalamMasa(pas, p), l = kelompokkan(b, x => x.s[5], qtyPakai).sort((x, y) => y.n - x.n); if (!l.length) return {teks: `Belum ada pemakaian${masaTanya(p)}${UR.length ? ' di ' + namaKe(UR) : ''}.`};
    return {teks: `Paling sering dipakai${UR.length ? ' di ' + namaKe(UR) : ''}${masaTanya(p)}: ${l[0].k}, ${num(l[0].n)} kali. Berikutnya ${namaKe(l.slice(1, 4).map(x => `${x.k} (${num(x.n)})`))}.`, judul: ['NAMA SPAREPART', 'BERAPA KALI', 'QTY DIPAKAI', 'TERAKHIR'], baris: (p.batas ? l.slice(0, p.batas) : l).map(x => [x.k, x.n, bulat(x.j), 'D:' + x.t]), nama: 'Paling sering dipakai', menu: 'dash', unduh: p.unduh};
  }
  return null;
}
/* Ringkasan siap kirim untuk atasan, dengan rincian di Excel. */
async function laporanSingkat(p) {
  const kini = D.budget.kini, m = p.dari && p.dari.slice(0, 7) <= kini ? p.dari.slice(0, 7) : kini, l = geserBulan(m, -1), a = totalBulan(m), b = totalBulan(l), r = rencanaUtuh(m), S = beliSemua().filter(x => x.t.slice(0, 7) === m), kt = kelompokkan(S, x => x.k, x => x.n).sort((x, y) => y.j - x.j), P = m === D.kepatuhan.bulan ? D.kepatuhan.baris : (D.kepatuhan.riwayat || {})[m] || [], tl = terlambat(), pb = perluBeli(), tg = bolehAs('po') ? (po.daftar || []).filter(x => x.status === 'MENUNGGU') : [], dn = butuh().filter(x => x.t.slice(0, 7) === geserBulan(kini, 1));
  const poin = [`Pembelian ${rp(a)}${b ? `, ${naikTurun(persen(a, b))} dari ${namaBulan(l)}` : ''}${r ? ` dan ${num(Math.round(a / r * 100))}% dari rencana ${rp(r)}` : ''}`];
  if (kt.length) poin.push(`Pengeluaran terbesar: ${namaKe(kt.slice(0, 3).map(x => `${x.k} (${rp(x.j)})`))}`);
  if (P.length) poin.push(`Kepatuhan service ${num(persenPatuh(P))}%, ${num(P.filter(x => x.ok).length)} dari ${num(P.length)}`);
  if (m === kini) { poin.push(`${num(tl.length)} jadwal service sudah lewat`, `${num(pb.length)} barang di bawah minimum stok${pb.length ? `, perkiraan biaya ${rp(jumlahKan(pb, x => x.biaya))}` : ''}`, `DEADSTOCK ${num(D.stok.dead.length)} barang senilai ${rp(jumlahKan(D.stok.dead, beliDead))}`); if (tg.length) poin.push(`${num(tg.length)} Purchase Order menunggu approval, total ${rp(jumlahKan(tg, x => x.total))}`); poin.push(`Kebutuhan ${namaBulan(geserBulan(kini, 1))} menurut jadwal ${rp(jumlahKan(dn, x => x.n))}`); }
  const K = {judul: [D.budget.judulKategori, 'JUMLAH PEMBELIAN', 'TOTAL BELI'], baris: kt.map(x => [x.k, x.n, Math.round(x.j)])};
  return {teks: `Laporan ${USAHA[usaha].nama}, ${namaBulan(m)}:`, poin: poin, ...K, rapat: 1, nama: 'Laporan ' + namaBulan(m), menu: 'dash', unduh: p.unduh, lembar: [{nama: 'Ringkasan', judul: ['RINGKASAN'], baris: poin.map(x => [x])}, {nama: 'Pembelian per kategori', ...K}, {nama: 'Rincian pembelian', judul: [D.budget.judulKategori, ...D.budget.judulBelanja], baris: S.map(x => [x.k, ...x.s])}, {nama: 'Service lewat jadwal', judul: D.service.judul, baris: tl.map(x => x.s)}, {nama: 'Perlu dibeli', ...tabelBeli(pb)}]};
}
/* ---- Nalar BLNX: pertanyaan bertahap, perulangan per unit, barang, atau bulan, syarat, dan simulasi bulan demi bulan ---- */
const ANGKA_KATA = {nol: 0, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10, sebelas: 11, seratus: 100, seribu: 1000, setengah: .5};
/* Ucapan dirapikan: "el nol sembilan" menjadi L-09, "dua puluh lima" menjadi 25. */
function rapiSuara(t) {
  const w = t.toLowerCase().replace(/be ?el ?en ?eks|b l n x|belen ?e?x|blenk?s/g, 'blnx').replace(/\b(l|f|d|dt|ex) ?(nol|kosong|0)? ?(satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan)\b/g, (_, a, b, c) => a + '-' + pad(ANGKA_KATA[c])).replace(/\bel (nol |kosong |0 ?)?(satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|\d{1,2})\b/g, (_, b, c) => 'l-' + pad(ANGKA_KATA[c] || +c)).replace(/\bef (nol |kosong |0 ?)?(satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|\d{1,2})\b/g, (_, b, c) => 'f-' + pad(ANGKA_KATA[c] || +c)).replace(/\b(l|f) ?-? ?0?(\d{1,2})\b/g, (_, a, n) => a + '-' + pad(+n)).split(/\s+/), o = [];
  let n = null, tot = 0; const tutup = () => { if (n !== null || tot) o.push(String(bulat(tot + (n || 0))).replace('.', ',')); n = null; tot = 0; };
  w.forEach(k => {
    if (Object.hasOwn(ANGKA_KATA, k)) { if (n !== null && n % 10 && ANGKA_KATA[k] < 10) tutup(); n = (n || 0) + ANGKA_KATA[k]; }
    else if (k === 'belas' && n !== null) n += 10; else if (k === 'puluh' && n !== null) n = n - n % 10 + n % 10 * 10; else if (k === 'ratus' && n !== null) n = n - n % 10 + n % 10 * 100;
    else if (k === 'ribu' && n !== null) { tot += n * 1000; n = null; }
    else if (k === 'juta' && n !== null) { tot += n * 1e6; n = null; } else { tutup(); o.push(k); }
  }); tutup(); return o.join(' ').replace(/\b(dua|tiga) ?kali\b/g, '$1 kali');
}
const uangTanya = t => { const m = t.toLowerCase().replace(/rp\.?\s*/g, '').match(/\b(\d[\d.]*(?:,\d+)?)\s*(ribu|rb|juta|jt|miliar|milyar|m)?\b(?! ?(bulan|hari|item|unit|liter|ltr|pcs|kali))/); return m ? keAngka(m[1]) * ({ribu: 1e3, rb: 1e3, juta: 1e6, jt: 1e6, miliar: 1e9, milyar: 1e9, m: 1e9}[m[2]] || 1) : null; };
/* "cari unit yang telat, lalu hitung biayanya": dikerjakan satu per satu, hasil langkah sebelumnya dipakai langkah berikutnya. */
function langkahTanya(t) {
  const l = t.replace(/\s+/g, ' ').split(/(?:\s*[,.]?\s*(?<!\b(?:bulan|tahun|minggu|hari|yang|waktu|kemarin|beberapa) )\b(?:lalu|kemudian|setelah itu|habis itu|abis itu|selanjutnya|trus|terus)\b,?\s+(?!menerus|ini))|(?:\s*[;?\n]+\s*(?=\S))|(?:(?<!rp)\.\s+(?=\D))|(?:,?\s+dan\s+(?=(?:hitung|cari|urutkan|jumlahkan|bandingkan|cek|sebutkan|tampilkan|unduh|buatkan)\b))/i).map(x => x.trim()).filter(x => x.length > 2);
  return l.length > 1 && l.length <= 8 ? l : null;
}
const AMBIL_BARANG = /^(NAMA (ITEM|SPAREPARTS?|BARANG))$/, AMBIL_UNIT = /^NO\. UNIT$/;
/* Barang dan unit di jawaban terakhir, supaya "itu", "barangnya", dan "unitnya" dimengerti. */
function konteksAs() {
  const t = as.tabel; if (!t) return null;
  const i = t.judul.findIndex(j => AMBIL_BARANG.test(j)), u = t.judul.findIndex(j => AMBIL_UNIT.test(j)), q = t.judul.findIndex(j => /^(KURANG|KEBUTUHAN|BELI|QTY|Pembulatan)$/i.test(j)), s = t.judul.findIndex(j => /SELISIH STOCK/.test(j)), o = new Map(), ada = x => x !== undefined && T(x) && x !== '-';
  if (i >= 0) t.baris.forEach(b => { if (!ada(b[i])) return; const k = T(b[i]), n = q >= 0 && typeof b[q] === 'number' ? b[q] : s >= 0 && typeof b[s] === 'number' ? Math.max(0, -b[s]) : 1, y = o.get(k) || {nama: b[i], n: 0}; y.n = bulat(y.n + n); o.set(k, y); });
  return {barang: [...o.values()], unit: u >= 0 ? [...new Set(t.baris.map(b => b[u]).filter(ada))] : [], jumlah: q >= 0 || s >= 0, t: t};
}
const MERUJUK = /\b(itu|tadi|tersebut|semuanya|masing-masing|di ?atas|barangnya|itemnya|unitnya|stoknya|sisanya|harganya|biayanya|totalnya|nilainya|su(?:p)?pliernya|jadwalnya|pemakaiannya|kebutuhannya|rinciannya)\b/;
const SIFAT = {stok: /stok|sisa|tinggal|cukup|habis|kosong|tersedia|kurang/, harga: /harga|murah|mahal/, supplier: /sup?plier|beli di ?mana|dimana|langganan/, biaya: /biaya|total|uang|budget|dana|rupiah|nilai|beli/, jadwal: /jadwal|ganti|service|terlambat|telat|lewat/, pakai: /rata|sering|per bulan|pemakaian|dipakai|terakhir pakai/};
const sifatTanya = q => Object.keys(SIFAT).filter(k => SIFAT[k].test(q));
const batasAngka = q => { const m = q.match(/(di ?atas|lebih (?:dari|besar dari)|minimal|di ?bawah|kurang dari|maksimal) (.+)/); if (!m) return null; const n = uangTanya(m[2]); return n === null ? null : {n: n, naik: /atas|lebih|minimal/.test(m[1])}; };
/* Perulangan per barang: tiap barang dicek stok, harga, jadwal, dan pemakaiannya. */
async function tiapBarang(l, q, jumlah) {
  let f = sifatTanya(q); if (!l.length) return null; if (!f.length) { if (!/barangnya|itemnya|apa saja|rinci|daftar/.test(q)) return null; f = ['stok']; }
  const D1 = tampilMenu('dash') && D, s = f.some(x => /stok|biaya/.test(x)) ? await stokNama() : null, h = D1 ? hargaAkhir() : new Map(), R = f.includes('pakai') ? await riwayatPakai() : null, j = new Map(); if (D1) jadwal().forEach(x => { const k = T(x.s[4]), y = j.get(k); if (!y || x.t < y.t) j.set(k, {t: x.t, u: x.s[0]}); });
  const batas = geserBulan(HARI.slice(0, 7), -12) + HARI.slice(7), pakai = k => { const b = (R || []).filter(x => T(x.s[5]) === k); return {n: bulat(jumlahKan(b.filter(x => x.t >= batas), qtyPakai) / 12), t: b.reduce((a, x) => x.t > a ? x.t : a, '')}; };
  let b = l.map(x => { const k = T(x.nama), y = s && s.get(k), a = h.get(k), d = j.get(k), p = R ? pakai(k) : null; return {nama: x.nama, n: x.n, stok: y ? y.n : 0, sat: y ? y.sat : a ? a.sat : '', h: a ? a.h : null, sup: a ? a.sup : '-', j: d, biaya: a ? a.h * x.n : 0, p: p}; });
  const semula = b.length, tg = []; const saring = (c, t) => { b = b.filter(c); tg.push(t); };
  if (s && /(tidak|belum|ga|gak|nggak) cukup|kurang\b(?! dari)/.test(q)) saring(x => x.stok < (jumlah ? 1 : x.n) || jumlah && x.n > 0 && x.stok < x.n, 'stoknya tidak cukup');
  else if (s && /habis|kosong|tidak ada stok/.test(q)) saring(x => x.stok <= 0, 'stoknya habis'); else if (s && /(yang|mana).*(cukup|masih ada|tersedia)/.test(q)) saring(x => x.stok >= x.n && x.stok > 0, 'stoknya masih cukup');
  const ba = batasAngka(q); if (ba) { const g = f.includes('biaya') && D1 ? x => x.biaya : f.includes('harga') && D1 ? x => x.h || 0 : x => x.stok, nm = f.includes('biaya') && D1 ? 'biayanya' : f.includes('harga') && D1 ? 'harganya' : 'stoknya'; saring(x => ba.naik ? g(x) > ba.n : g(x) < ba.n, `${nm} ${ba.naik ? 'di atas' : 'di bawah'} ${nm === 'stoknya' ? num(ba.n) : rp(ba.n)}`); }
  if (/murah|kecil|sedikit/.test(q)) b.sort((x, y) => (x.h === null ? 9e15 : x.h) - (y.h === null ? 9e15 : y.h)); else if (/mahal/.test(q)) b.sort((x, y) => (y.h || 0) - (x.h || 0)); else if (f.includes('biaya')) b.sort((x, y) => y.biaya - x.biaya);
  if (!b.length) return {teks: `Dari ${num(semula)} barang tadi, tidak ada yang ${tg.join(' dan ')}.`};
  const kol = [['NAMA ITEM', x => x.nama, 1], ['STOK', x => x.stok, f.includes('stok')], [jumlah ? 'KEBUTUHAN' : 'QTY', x => x.n, jumlah || f.includes('biaya')], ['HARGA TERAKHIR', x => x.h === null ? '' : x.h, D1 && f.some(y => /harga|biaya|supplier/.test(y))], ['TOTAL', x => x.h === null ? '' : Math.round(x.biaya), D1 && f.includes('biaya')], ['SUPPLIER TERAKHIR', x => x.sup, D1 && f.some(y => /harga|supplier/.test(y))], ['JADWAL GANTI TERDEKAT', x => x.j ? 'D:' + x.j.t : '-', D1 && f.includes('jadwal')], ['NO. UNIT', x => x.j ? x.j.u : '-', D1 && f.includes('jadwal')], ['RATA-RATA PER BULAN', x => x.p.n, !!R], ['TERAKHIR DIPAKAI', x => x.p.t ? 'D:' + x.p.t : '-', !!R]].filter(x => x[2]);
  if (kol.length < 2) return null;
  const tanpa = f.includes('biaya') && D1 ? b.filter(x => x.h === null).length : 0, tot = jumlahKan(b, x => x.biaya);
  return {teks: `${tg.length ? `${num(b.length)} dari ${num(semula)} barang tadi ${tg.join(' dan ')}.` : `Saya cek ${num(b.length)} barang tadi satu per satu.`}${f.includes('biaya') && D1 ? ` Total ${rp(tot)}, memakai harga beli terakhir.` : ''}`, poin: [/mahal/.test(q) && b[0].h ? `Termahal ${b[0].nama}, ${rp(b[0].h)}` : /murah/.test(q) && b[0].h ? `Termurah ${b[0].nama}, ${rp(b[0].h)}` : '', tanpa ? `${num(tanpa)} barang belum punya harga beli, jadi belum ikut dihitung` : ''].filter(Boolean), judul: kol.map(x => x[0]), baris: b.map(x => kol.map(y => y[1](x))), nama: 'Hasil cek barang', menu: D1 ? 'dash' : ''};
}
/* Perulangan per unit: jadwal lewat, biaya, budget, KM/HM, dan kepatuhan tiap unit. */
async function tiapUnit(l, q, p) {
  const D1 = tampilMenu('dash') && D, f = re => re.test(q), R = f(/biaya|boros|ganti|pakai|riwayat/) ? await riwayatPakai() : null; if (f(/\b(km|hm)\b|jalan/) && bolehAs('kmhm')) await ambilKM();
  const h = D1 ? hargaAkhir() : new Map(), pd = p.dari ? p : {dari: geserBulan(HARI.slice(0, 7), -11) + '-01', sampai: HARI.slice(0, 7) + '-31'}, m = p.dari ? p.dari.slice(0, 7) : D1 ? D.budget.kini : '';
  const pk = new Map(); if (R) dalamMasa(R, pd).forEach(x => { const k = T(x.s[1]), y = pk.get(k) || [0, 0], a = h.get(T(x.s[5])); pk.set(k, [y[0] + 1, y[1] + (a ? a.h * qtyPakai(x) : 0)]); });
  const kp = D1 ? (m === D.kepatuhan.bulan || !p.dari ? D.kepatuhan.baris : (D.kepatuhan.riwayat || {})[m] || []) : [], lewatU = (u, l) => l.filter(x => T(x.s[0]) === T(u) && x.t < HARI), lw = (u, k) => lewatU(u, k === 1 ? D.service.service : D.service.non).length, bd = u => butuh().filter(x => T(x.s[0]) === T(u) && (p.dari ? x.t.slice(0, 7) >= p.dari.slice(0, 7) && x.t.slice(0, 7) <= p.sampai.slice(0, 7) : x.t.slice(0, 7) === m));
  if (D1 && f(/barang|item|sparepart|apa saja|rinci/) && f(/barangnya|itemnya|rinciannya|barang apa|apa saja|sparepart apa|barang yang/)) {
    const lewat = f(/lewat|telat|terlambat/) || !p.dari && as.tabel && /TIMELINE|LEWAT/.test(as.tabel.judul.join()), b = l.flatMap(u => p.dari ? bd(u).map(x => [u, x.s[2], x.s[3], 'D:' + x.t]) : (lewat ? lewatU(u, jadwal()) : jadwal().filter(x => T(x.s[0]) === T(u) && selisih(x.t) <= 30)).map(x => [u, x.s[4], 1, 'D:' + x.t]));
    return b.length ? {teks: `${num(b.length)} barang untuk ${num(new Set(b.map(x => x[0])).size)} unit itu${p.dari ? masaTanya(p) : lewat ? ', semuanya sudah lewat jadwal' : ', jadwalnya lewat atau dalam 30 hari'}.`, judul: ['NO. UNIT', 'NAMA SPAREPART', 'QTY', 'JADWAL GANTI'], baris: b, nama: 'Barang per unit', menu: 'dash'} : {teks: 'Tidak ada barang yang perlu diganti untuk unit itu.'};
  }
  const kol = [['NO. UNIT', u => u, 1], ['SERVICE LEWAT JADWAL', u => lw(u, 1), D1 && f(/lewat|telat|terlambat|jadwal|service|kondisi|keadaan/)], ['NON SERVICE LEWAT JADWAL', u => lw(u, 2), D1 && f(/lewat|telat|terlambat|jadwal|non|kondisi|keadaan/)], ['BUDGET ' + (m ? namaBulan(m).toUpperCase() : ''), u => Math.round(jumlahKan(bd(u), x => x.n)), D1 && f(/budget|butuh|kebutuhan|anggaran|kondisi|keadaan/)], ['BERAPA KALI GANTI', u => (pk.get(T(u)) || [0])[0], R && f(/ganti|pakai|biaya|boros|riwayat/)], ['BIAYA SPAREPART', u => Math.round((pk.get(T(u)) || [0, 0])[1]), R && D1 && f(/biaya|boros/)], ['KEPATUHAN (%)', u => { const b = kp.filter(x => T(x.s[0]) === T(u)); return b.length ? persenPatuh(b) : '-'; }, D1 && f(/patuh|kondisi|keadaan/)], ['KM/HM SEKARANG', u => { const x = KM && KM.unit.find(y => T(y.u) === T(u)), d = x && milik(x.u).slice(-1)[0]; return d ? d[2] : x && typeof x.aktual === 'number' ? x.aktual : '-'; }, KM && f(/\b(km|hm)\b|jalan|kondisi|keadaan/)]].filter(x => x[2]);
  if (kol.length < 2) return null;
  const b = l.map(u => kol.map(k => k[1](u))), i = kol.length - 1, ang = b.every(x => typeof x[1] === 'number') ? 1 : i; b.sort((x, y) => (typeof y[ang] === 'number' ? y[ang] : -1) - (typeof x[ang] === 'number' ? x[ang] : -1));
  const uang = /BUDGET|BIAYA/.test(kol[ang][0]), t = jumlahKan(b, x => typeof x[ang] === 'number' ? x[ang] : 0), v = n => uang ? rp(n) : num(n);
  return {teks: `Saya hitung ${num(l.length)} unit satu per satu${R && f(/biaya|boros|ganti|pakai/) ? (p.dari ? masaTanya(p) : ' untuk 12 bulan terakhir') : ''}. ${typeof b[0][ang] === 'number' ? `${kol[ang][0]} terbesar ${b[0][0]}, ${v(b[0][ang])}${/%|KM\/HM/.test(kol[ang][0]) ? '' : ` dari total ${v(t)}`}.` : ''}`, judul: kol.map(x => x[0]), baris: b, rapat: 1, nama: 'Per unit', menu: 'dash'};
}
/* Perulangan per bulan untuk beberapa data sekaligus. */
async function tiapBulan(q, p) {
  if (!(tampilMenu('dash') && D)) return null;
  const kini = D.budget.kini, nb = q.match(/(\d+) bulan/), a = p.dari ? p.dari.slice(0, 7) : geserBulan(kini, 1 - (nb ? Math.min(24, +nb[1]) : 6)), z = p.dari ? p.sampai.slice(0, 7) : kini, bl = []; for (let m = a; m <= z && bl.length < 24; m = geserBulan(m, 1)) bl.push(m);
  const f = re => re.test(q), S = beliSemua(), R = f(/pemakaian|ganti|pakai/) ? await riwayatPakai() : null; if (f(/barang keluar/) && tampilMenu('keluar')) await muatBarang(); if (f(/purchase order|\bpo\b/) && bolehAs('po') && !po.daftar) await muatDaftar();
  const pt = m => m === D.kepatuhan.bulan ? D.kepatuhan.baris : (D.kepatuhan.riwayat || {})[m], kol = [['PEMBELIAN', m => Math.round(jumlahKan(S.filter(x => x.t.slice(0, 7) === m), x => x.n)), f(/beli|belanja|pengeluaran/)], ['RENCANA', m => { const r = rencanaUtuh(m); return r === null ? '-' : Math.round(r); }, f(/rencana|budget|anggaran/)], ['KEPATUHAN (%)', m => { const b = pt(m); return b && b.length ? persenPatuh(b) : '-'; }, f(/patuh/)], ['BERAPA KALI GANTI', m => R.filter(x => x.t.slice(0, 7) === m).length, R], ['BARANG KELUAR', m => B.keluar.filter(x => x[4].slice(0, 7) === m).length, B && f(/barang keluar/)], ['PURCHASE ORDER', m => po.daftar.filter(x => String(x.tgl).slice(0, 7) === m).length, po.daftar && f(/purchase order|\bpo\b/)]].filter(x => x[2]);
  if (kol.length < 2) return null;
  const b = bl.map(m => [namaBulan(m), ...kol.map(k => k[1](m))]);
  return {teks: `Saya hitung ${num(bl.length)} bulan satu per satu.`, poin: kol.map((k, i) => { const l = b.filter(x => typeof x[i + 1] === 'number'); if (!l.length) return ''; const t = l.reduce((x, y) => y[i + 1] > x[i + 1] ? y : x), r = jumlahKan(l, x => x[i + 1]) / l.length, v = n => /PEMBELIAN|RENCANA/.test(k[0]) ? rp(n) : num(Math.round(n * 10) / 10); return `${k[0]}: tertinggi ${t[0]} (${v(t[i + 1])}), rata-rata ${v(r)}`; }).filter(Boolean), judul: ['BULAN', ...kol.map(k => k[0])], baris: b, rapat: 1, nama: 'Per bulan', menu: 'dash'};
}
/* Simulasi stok satu barang, bulan demi bulan: dipakai, habis, lalu dibeli lagi. */
async function simulasiStok(q, p, t) {
  if (!(tampilMenu('dash') && D)) return null;
  const R = await riwayatPakai(), s = await stokNama(); if (!R || !s) return null;
  const nama = [...s.values()].map(x => x.nama).concat(R.map(x => x.s[5]), jadwal().map(x => x.s[4])), k = itemTanya(p, nama); if (!k.length) return null;
  const ck = cocokUtama(nama, k), nm = [...new Set(nama.filter(ck).map(T))]; if (nm.length > 25) return null;
  const kini = HARI.slice(0, 7), awal = jumlahKan([...s.values()].filter(x => nm.includes(T(x.nama))), x => Math.max(0, x.n)), sat = ([...s.values()].find(x => nm.includes(T(x.nama))) || {}).sat || '', dari12 = geserBulan(kini, -12), rata = jumlahKan(R.filter(x => nm.includes(T(x.s[5])) && x.t.slice(0, 7) >= dari12 && x.t.slice(0, 7) < kini), qtyPakai) / 12;
  const jd = m => jumlahKan(butuh().filter(x => nm.includes(T(x.s[2])) && x.t.slice(0, 7) === m), x => typeof x.s[3] === 'number' ? x.s[3] : 1), nb = q.match(/(\d+) bulan/), th = HARI.slice(0, 4), akhir = nb ? geserBulan(kini, Math.min(36, +nb[1]) - 1) : /akhir tahun|tahun ini/.test(q) ? th + '-12' : p.dari && p.sampai.slice(0, 7) > kini ? p.sampai.slice(0, 7) : geserBulan(kini, 11);
  const jm = t.toLowerCase().match(/(?:beli|pesan|order|isi)\s+(\d[\d.]*)(?! ?bulan| ?kali)/), paket = jm ? keAngka(jm[1]) : 0, hg = [...hargaAkhir()].filter(x => nm.includes(x[0])).sort((a, z) => a[1].t < z[1].t ? 1 : -1)[0], h = hg ? hg[1].h : 0;
  if (!rata && !butuh().some(x => nm.includes(T(x.s[2])))) return {teks: `${k.join(' ')}: stok ${num(awal)} ${sat}. Tidak ada pemakaian 12 bulan terakhir dan tidak ada jadwal ganti, jadi belum bisa diperkirakan kapan habisnya.`};
  let st = awal, habis = '', kali = 0, tot = 0, tanpa = awal, mulai = ''; const b = [];
  for (let m = kini; m <= akhir && b.length < 36; m = geserBulan(m, 1)) {
    const n = Math.ceil(Math.max(jd(m), rata) * 100) / 100, a = st; let beli = 0; tanpa -= n; if (tanpa < 0 && !habis) habis = m;
    while (st + beli < n) { beli += paket || Math.ceil(n - st); if (paket && beli > n * 1000) break; }
    if (beli) { kali++; tot += beli; if (!mulai) mulai = m; } st = bulat(st + beli - n); b.push([namaBulan(m), bulat(a), bulat(n), bulat(beli), st, h ? Math.round(beli * h) : '']);
  }
  const sd = namaBulan(akhir);
  return {teks: `${k.join(' ')}: stok ${num(awal)} ${sat} ${habis ? (habis === kini ? 'sudah tidak cukup untuk bulan ini' : `tidak cukup lagi di ${namaBulan(habis)}`) : `masih cukup sampai ${sd}`}.`, poin: [mulai ? `Pembelian berikutnya paling lambat ${mulai === kini ? 'sekarang' : 'awal ' + namaBulan(mulai)}` : '', kali ? `Sampai ${sd} perlu beli ${num(kali)} kali, total ${num(tot)} ${sat}${h ? `, sekitar ${rp(tot * h)}` : ''}` : '', `Kebutuhan per bulan memakai angka terbesar antara jadwal ganti dan rata-rata pemakaian (${num(Math.round(rata * 10) / 10)} ${sat})`].filter(Boolean), judul: ['BULAN', 'STOK AWAL', 'KEBUTUHAN', 'BELI', 'STOK AKHIR', 'BIAYA'], baris: b, rapat: 1, nama: 'Simulasi ' + k.join(' ').slice(0, 20), menu: 'dash'};
}
/* Simulasi uang: barang paling mendesak dibeli dulu, sisanya lanjut ke bulan berikutnya sampai selesai. */
function simulasiUang(q, t) {
  if (!(tampilMenu('dash') && D)) return null;
  const u = uangTanya(t); if (!u || u < 1000) return null;
  const tiap = /(per|tiap|setiap) bulan|sebulan|bulanan/.test(q), l = perluBeli(), ada = l.filter(x => x.a && x.a.h > 0), tanpa = l.length - ada.length, antre = ada.map(x => ({x: x, n: x.kurang})), b = [], rinci = []; if (!ada.length) return {teks: 'Tidak ada barang di bawah minimum stok yang punya harga, jadi tidak ada yang perlu dibeli dulu.'};
  let kas = 0, m = D.budget.kini, i = 0;
  while (antre.some(y => y.n > 0) && i < (tiap ? 36 : 1)) {
    kas += u; let pakai = 0, jenis = 0;
    for (const y of antre) { if (y.n <= 0) continue; const n = Math.min(y.n, Math.floor(kas / y.x.a.h)); if (n < 1) continue; y.n = bulat(y.n - n); const c = n * y.x.a.h; kas -= c; pakai += c; jenis++; rinci.push([namaBulan(m), y.x.nama, n, y.x.sat, y.x.a.h, Math.round(c), y.x.b ? 'D:' + y.x.b.t : '-', y.n]); }
    b.push([namaBulan(m), jenis, Math.round(pakai), Math.round(kas), antre.filter(y => y.n > 0).length]); if (!jenis && kas > Math.max(...antre.filter(y => y.n > 0).map(y => y.x.a.h))) break; m = geserBulan(m, 1); i++;
  }
  const butuhT = jumlahKan(ada, x => x.biaya), sisa = antre.filter(y => y.n > 0), JR = ['BULAN', 'NAMA ITEM', 'BELI', 'SATUAN', 'HARGA TERAKHIR', 'TOTAL', 'JADWAL GANTI TERDEKAT', 'MASIH KURANG'], info = [`Semua barang di bawah minimum stok butuh ${rp(butuhT)}`, tanpa ? `${num(tanpa)} barang belum punya harga beli, jadi belum ikut dihitung` : ''].filter(Boolean);
  if (tiap) return {teks: sisa.length ? `Dengan ${rp(u)} per bulan, ${num(sisa.length)} barang masih belum terpenuhi setelah ${num(b.length)} bulan.` : `Dengan ${rp(u)} per bulan, semua barang di bawah minimum stok terpenuhi dalam ${num(b.length)} bulan, selesai ${b[b.length - 1][0]}.`, poin: info, judul: ['BULAN', 'JENIS DIBELI', 'TOTAL BELI', 'SISA UANG', 'BELUM TERPENUHI'], baris: b, rapat: 1, nama: 'Simulasi belanja', menu: 'dash', lembar: [{nama: 'Per bulan', judul: ['BULAN', 'JENIS DIBELI', 'TOTAL BELI', 'SISA UANG', 'BELUM TERPENUHI'], baris: b}, {nama: 'Rincian', judul: JR, baris: rinci}]};
  return {teks: `Dengan ${rp(u)}, yang dibeli dulu ${num(rinci.length)} barang seharga ${rp(b[0][2])}, sisa uang ${rp(b[0][3])}. Urutannya dari jadwal ganti yang paling dekat.`, poin: [sisa.length ? `${num(sisa.length)} barang belum terpenuhi` : 'Semua barang di bawah minimum stok sudah terpenuhi', ...info], judul: JR.slice(1), baris: rinci.map(x => x.slice(1)), nama: 'Belanja dulu', menu: 'dash'};
}
/* "ulangi untuk L-09", "sama untuk bulan lalu", "ulangi untuk semua unit": pertanyaan terakhir dijalankan lagi, sekali atau berulang. */
async function ulangTanya(q, p) {
  const a = as.q; if (!a || !/^(ulang\w*|sama|kalau|terus|gimana|coba|untuk|lakukan|cek)\b/.test(q)) return null;
  const nama = [...(D ? jadwal().map(x => x.s[0]) : []), ...(KM ? KM.unit.map(x => x.u) : [])], U = unitTanya(q, nama), U0 = unitTanya(a, nama), lain = p.kata.filter(k => !U.some(u => T(u).includes(k)) && !/^(ULANG\w*|SEMUANYA|LAKUKAN|COBA)$/.test(k));
  if (lain.length || p.data && !p.tebak) return null;
  const buang = s => U0.reduce((x, u) => x.replace(new RegExp(u.replace('-', '[- ]?0?').toLowerCase(), 'g'), ' '), s).replace(/\s+/g, ' ').trim(), ganti = u => U0.length ? U0.reduce((x, y) => x.replace(new RegExp(y.toLowerCase(), 'g'), u.toLowerCase()), a) : a + ' ' + u.toLowerCase();
  const semua = /(semua|setiap|tiap|masing-masing) unit/.test(q), nb = q.match(/(\d+) bulan/), jalan = async l => { const b = []; for (const [n, s] of l) { const r = await jawabSatu(s, true).catch(() => null); b.push([n, r ? r.teks.replace(/\n/g, ' ') : '-']); } return b; };
  if (semua || U.length > 1) { const l = (semua ? [...new Set(nama)] : U).slice(0, 40); if (!l.length) return null; return {teks: `Pertanyaan tadi saya ulangi untuk ${num(l.length)} unit.`, judul: ['NO. UNIT', 'HASIL'], baris: await jalan(l.map(u => [u, ganti(u)])), nama: 'Per unit', menu: 'dash'}; }
  const BL = /\b(bulan (ini|lalu|depan)|(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)( 20\d\d)?|tahun ini|hari ini|kemarin)\b/g, tanpaBulan = buang(a) === a ? a.replace(BL, ' ') : a.replace(BL, ' ');
  if (nb && /terakhir|lalu|ke belakang/.test(q)) { const kini = HARI.slice(0, 7), l = Array.from({length: Math.min(24, +nb[1])}, (_, i) => geserBulan(kini, -i)).map(m => [namaBulan(m), tanpaBulan + ' ' + namaBulan(m).toLowerCase()]); return {teks: `Pertanyaan tadi saya ulangi untuk ${num(l.length)} bulan.`, judul: ['BULAN', 'HASIL'], baris: await jalan(l), nama: 'Per bulan', menu: 'dash'}; }
  if (U.length === 1) return {...await jawabSatu(ganti(U[0])), q: ganti(U[0])};
  if (p.dari && as.analisis) { const m = (q.match(BL) || [])[0]; if (m) { const s = tanpaBulan.trim() + ' ' + m; return {...await jawabSatu(s), q: s}; } }
  return null;
}
/* Syarat: "kalau stok oli mesin kurang dari 100, hitung biaya beli 200 liter". */
async function syaratTanya(t) {
  const m = t.toLowerCase().match(/^(?:kalau|jika|bila|kalo|apabila)\s+(?:stok|sisa)(?:nya)?\s+(.+?)\s+(kurang dari|di ?bawah|lebih dari|di ?atas)\s+(\d[\d.]*)\s*\w{0,6}?\s*(?:,|maka|,\s*maka)\s*(.+)$/); if (!m) return null;
  const s = await stokNama(); if (!s) return null; const l = [...s.values()], k = itemTanya(bacaTanya(m[1]), l.map(x => x.nama)); if (!k.length) return null;
  const ck = cocokUtama(l.map(x => x.nama), k), n = jumlahKan(l.filter(x => ck(x.nama)), x => x.n), b = keAngka(m[3]), ya = /kurang|bawah/.test(m[2]) ? n < b : n > b, awal = `Stok ${k.join(' ')} sekarang ${num(bulat(n))}`;
  if (!ya) return {teks: `${awal}, jadi syaratnya belum terpenuhi dan tidak perlu dilanjutkan.`};
  const isi = itemTanya(bacaTanya(m[4]), l.map(x => x.nama)).length ? m[4] : m[4].replace(/\b(beli|pesan)\b(?:\s+(\d[\d.,]*\s*\w+))?/, (_, a, c) => `${a} ${k.join(' ').toLowerCase()} ${c || ''}`), tny = /biaya|harga/.test(isi) && !/berapa/.test(isi) ? isi + ' berapa' : isi, r = await jawabSatu(rapiTanya(tny), false, tny);
  return {...r, teks: `${awal}, jadi syaratnya terpenuhi. ${r.teks}`};
}
/* Satu langkah yang bergantung pada hasil sebelumnya atau memakai perulangan. null: bukan pertanyaan seperti itu. */
async function nalar(q, p, t, rantai) {
  const ada = re => re.test(q), asli = t.toLowerCase().replace(/(\w)[ -]nya\b/g, '$1nya'), K = konteksAs(), rujuk = MERUJUK.test(asli), D1 = tampilMenu('dash'); if (D1 && !D) await muat();
  const sy = await syaratTanya(t); if (sy) return sy;
  if (K && /^(tolong |coba )?(unduh|download|excel|simpan ke excel)( (excel|itu|tadi|datanya|filenya|semua|semuanya|hasilnya))*$/.test(q)) return {teks: 'Ini filenya.', judul: K.t.judul, baris: K.t.baris, nama: K.t.nama || 'Data', menu: K.t.menu, unduh: true};
  const ul = await ulangTanya(q, p); if (ul) return ul;
  if (ada(/\b(simulasi\w*|kapan (harus |saya |kita |perlu )*(di)?(beli|pesan|order)\w* lagi|berapa kali (harus |perlu )?beli|habis kapan|kapan habis|beli lagi kapan|sampai akhir tahun)\b/) && !ada(/budget (bulan|tahun)/)) { const u = uangTanya(asli) >= 1e5 ? simulasiUang(q, asli) : null; const s = u || await simulasiStok(q, p, t); if (s) return s; }
  if (ada(/\b(uang|dana|budget|modal|anggaran|punya|kalau|cuma)\b/) && ada(/beli|belanja|cukup|selesai|terpenuhi|dapat/) && uangTanya(asli) >= 1e5 && !unitTanya(q, D ? jadwal().map(x => x.s[0]) : []).length) { const u = simulasiUang(q, asli); if (u) return u; }
  const nu = D ? [...new Set(jadwal().map(x => x.s[0]))] : KM ? KM.unit.map(x => x.u) : [];
  if (ada(/(setiap|tiap|semua|masing-masing|per) unit/) && !ada(/berapa unit/)) { const r = await tiapUnit(nu, q, p); if (r && (r.judul.length > 2 || ada(/setiap|semua|masing/))) return r; }
  if (ada(/(setiap|tiap|per|masing-masing) bulan|bulan (demi|per) bulan/)) { const r = await tiapBulan(q, p); if (r) return r; }
  if (!K || !(rujuk || rantai)) return null;
  if (rujuk && /^(yang |tolong |coba )*(di ?atas |itu |tadi )*,? ?(urut|jumlahkan)/.test(q)) return null;      // urutan dan jumlah tabel sebelumnya sudah dikerjakan analisis
  if (K.unit.length && (!K.barang.length || ada(/\bunit/)) && !(rantai && unitTanya(q, nu).length)) { const r = await tiapUnit(K.unit, q + (/barangnya|itemnya|rinciannya/.test(asli) ? ' barangnya' : ''), p); if (r) return r; }
  if (K.barang.length && !(itemTanya(p, D ? beliSemua().map(x => x.s[3]) : []).length && !rujuk)) return tiapBarang(K.barang.slice(0, 400), q + (asli.match(/\b(su(p)?plier|barang|item|rincian)nya\b/g) || []).map(x => ' ' + x.replace('suplier', 'supplier')).join(''), K.jumlah);
  return null;
}
/* Satu pertanyaan utuh: analisis dulu, lalu pencarian data biasa. diam: tidak mengubah ingatan percakapan. */
async function jawabSatu(q, diam, t) {
  const p0 = bacaTanya(q), p = diam ? p0 : sambung(q, p0); let h = await otak(q, p0, t || q); if (!diam) as.analisis = !!h;
  const bagian = h ? null : pecahTanya(q, p);
  if (bagian) { const l = []; for (const y of bagian) l.push(await jalankan(y)); const isi = l.filter(y => y.baris); if (isi.length > 1) h = {teks: 'Ini datanya:', bagian: l, nama: isi.map(y => y.nama).join(' dan ').slice(0, 90), lembar: isi.map(y => ({nama: y.nama.slice(0, 31), judul: y.judul, baris: y.baris})), unduh: p.unduh}; else if (isi.length) { h = isi[0]; h.teks = l.map(y => y.teks).join(' '); } }
  h = h || await jalankan(p); if (!diam && p.jenis === 'data' && p.data) as.p = p; return h;
}
async function satuLangkah(t, rantai) {
  const q = rapiTanya(t), n = await nalar(q, bacaTanya(q), t, rantai), h = n || await jawabSatu(q, false, t);
  if (h.baris && h.baris.length && h.judul) as.tabel = {judul: h.judul, baris: h.baris, nama: h.nama, menu: h.menu}; else if (h.bagian) as.tabel = null;
  if (!n || h.q) as.q = h.q || q; return h;
}
async function berantai(l) {
  const o = [], f = x => String(x).replace(/[\[\]*?:\\/]/g, ' ').slice(0, 27); let unduh = false;
  for (let i = 0; i < l.length; i++) {
    if (/^(tolong |coba )?(unduh|download)( (excel|itu|semua|semuanya|hasilnya|datanya))*$/i.test(l[i])) { unduh = true; continue; }
    kabarAs(`Langkah ${i + 1} dari ${l.length}: ${l[i]}`); o.push({...await satuLangkah(l[i], i > 0), langkah: l[i]});
    if (!as.tabel || !(o[i] && o[i].baris && o[i].baris.length) && /^(tidak ada|belum ada|dari .* tidak ada)/i.test(o[o.length - 1].teks)) { if (i < l.length - 1 && /tidak ada|belum ada/i.test(o[o.length - 1].teks)) { o[o.length - 1].teks += ' Langkah berikutnya tidak saya lanjutkan.'; break; } }
  }
  if (o.length === 1) return {...o[0], unduh: unduh || o[0].unduh};
  const isi = o.filter(x => x.baris && x.baris.length);
  return {teks: `Saya kerjakan ${num(o.length)} langkah:`, bagian: o.map((x, i) => ({...x, unduh: false, maks: i < o.length - 1 ? 4 : 10})), nama: 'Hasil ' + o.length + ' langkah', lembar: isi.map((x, i) => ({nama: `${i + 1} ${f(x.nama || 'Hasil')}`, judul: x.judul, baris: x.baris})), unduh: unduh && isi.length > 0, menu: o[o.length - 1].menu};
}
async function otak(q, p, asli) {
  const ada = re => re.test(q), kata = q.split(' '), dash = tampilMenu('dash');
  if (kata.length <= 5 && ada(/^(halo+|hai+|hi|hello|hey|hei|assalam\w*|permisi|pagi|siang|sore|malam|selamat (pagi|siang|sore|malam)|tes|test|p)\b/)) return {teks: `Halo, ${saya.nama.trim().split(/\s+/)[0]}! Saya BLNX. Mau saya bantu apa? Tulis saja dengan bahasa biasa, atau kirim foto barcode.`, contoh: 1};
  if (ada(/\b(makasih|terima ?kasih|thanks|thank you|thx|trims|mantap|oke? sip|sip)\b/) && kata.length <= 6) return {teks: 'Sama-sama! Kalau ada lagi, tulis saja di sini.'};
  if (ada(/siapa (nama )?(kamu|anda|lu|lo)|nama ?(kamu|mu)\b|(kamu|anda) (siapa|bisa apa|bisa bantu)|bisa (apa|bantu apa)/)) return {teks: 'Saya BLNX. Yang bisa saya kerjakan:', poin: ['Menjawab soal stok, pembelian, service, budget, KM/HM, pemakaian, dan Purchase Order', 'Memberi saran barang yang perlu dibeli beserta alasannya', 'Membandingkan pengeluaran antar bulan dan harga antar supplier', 'Memproses foto: barang keluar, stock opname, pemakaian, dan lampiran PO', 'Menyiapkan file Excel dari jawaban mana pun'], contoh: 1};
  if (p.jenis === 'bantuan') return null;
  const an = await analisis(q, p, asli); if (an) return an;
  const lj = await tanyaLaju(q); if (lj) return lj;
  const sb = await sisaBarang(q, p); if (sb) return sb;
  if (dash && !D) await muat();
  const D1 = dash && D;
  // ringkasan keadaan
  if (D1 && ada(/\b(ringkas\w*|rangkum\w*|kondisi|keadaan|situasi|overview|ada masalah|masalah apa|apa kabar|ada apa|update|perhatian|perhatikan|penting)\b/) && !p.kata.length && !/^(kmhm|rencana|po|opname|keluar)$/.test(p.data)) {
    const b = perluBeli(), t = terlambat(), kini = D.budget.kini, a = totalBulan(kini), r = rencanaUtuh(kini), mg = b.filter(x => x.hari <= 14), poin = [];
    if (t.length) poin.push(`${num(t.length)} jadwal service sudah lewat, terbanyak di ${(o => Object.keys(o).sort((x, y) => o[y] - o[x])[0])(t.reduce((o, x) => (o[x.s[0]] = (o[x.s[0]] || 0) + 1, o), {}))}`);
    if (b.length) poin.push(`${num(b.length)} barang di bawah minimum stok${mg.length ? `, ${num(mg.length)} di antaranya dipakai dalam 14 hari ini` : ''}`);
    poin.push(`Pembelian ${namaBulan(kini)} ${rp(a)}${r ? `, ${num(Math.round(a / r * 100))}% dari rencana ${rp(r)}` : ''}`);
    if (D.stok.dead.length) poin.push(`${num(D.stok.dead.length)} barang DEADSTOCK senilai ${rp(jumlahKan(D.stok.dead, beliDead))}`);
    const tg = (po.daftar || []).filter(x => x.status === 'MENUNGGU'); if (tg.length && bolehAs('po')) poin.push(`${num(tg.length)} Purchase Order menunggu approval, total ${rp(jumlahKan(tg, x => x.total))}`);
    if (B) { const k = B.keluar.filter(x => x[3] > 0); if (k.length) poin.push(`${num(k.length)} barang keluar belum dicatat di PEMAKAIAN`); }
    return {teks: `Keadaan ${tgl(HARI)}:`, poin: poin, akhir: mg.length ? `Yang saya dahulukan: beli ${namaKe(mg.slice(0, 3).map(x => x.nama))}, karena jadwal gantinya sudah dekat dan stoknya kurang.` : t.length ? 'Yang saya dahulukan: selesaikan service yang sudah lewat.' : 'Tidak ada yang mendesak.', ...(b.length ? tabelBeli(b) : {}), nama: 'Perlu dibeli', menu: 'dash'};
  }
  // saran pembelian
  if (D1 && ada(/(apa|barang|item|mana|sparepart).*(harus|perlu|wajib|sebaiknya|mesti|bagusnya|butuh).*(beli|pesan|stok|siap)|(harus|perlu|wajib|mesti|sebaiknya).*(beli|pesan).*(apa|dulu|mana)|prioritas|rekomendasi|\bsaran\b|(beli|pesan) apa|belanja apa|mendesak|urgent/)) {
    let b = perluBeli(); if (p.kata.length) { const k = perbaikiKata(p.kata, b.map(x => x.nama)), c = b.filter(x => cocokNama(x.nama, k)); if (c.length) b = c; }
    if (!b.length) return {teks: 'Belum ada yang perlu dibeli. Semua barang masih di atas minimum stok.', menu: 'dash'};
    const m = b.filter(x => x.hari <= 45), u = m[0] || b[0];
    return {teks: `Mulai dari ${u.nama}: stoknya kurang ${num(u.kurang)} ${u.sat}${u.b ? `, dan ${u.b.u} ${u.hari < 0 ? 'sudah lewat jadwal ganti sejak' : 'dijadwalkan ganti'} ${tgl(u.b.t)}` : ''}${u.a ? `. Terakhir dibeli dari ${u.a.sup} seharga ${rp(u.a.h)}` : ''}.`, poin: [m.length ? `${num(m.length)} barang dipakai dalam 45 hari, perkiraan biayanya ${rp(jumlahKan(m, x => x.biaya))}` : '', b.length > m.length ? `${num(b.length - m.length)} barang lain kurang dari minimum, tetapi belum ada jadwal ganti yang dekat, jadi bisa menyusul (${rp(jumlahKan(b.filter(x => !m.includes(x)), x => x.biaya))})` : ''].filter(Boolean), ...tabelBeli(b), nama: 'Saran pembelian', menu: tampilMenu('pembelian') ? 'pembelian' : 'dash', unduh: p.unduh};
  }
  if (D1 && ada(/realisasi|\b(aktual|actual)\b|terealisasi|(budget|anggaran|rencana).*(dipakai|terpakai|kepakai|sisa|habis|tercapai|lewat|melebihi|over|dibanding|pembelian|belanja)|(dipakai|terpakai|sisa|over|melebihi|pembelian|belanja).*(budget|anggaran)/) && !ada(/\b(km|hm)\b|rencana kerja|service|patuh/)) return rencanaRealisasi(p);
  // perbandingan bulan dan sebabnya
  if (D1 && !p.kata.length && ada(/banding|\bvs\b|naik|turun|kenapa|boros|hemat|selisih/) && (ada(/bulan|budget|biaya|pengeluaran|belanja|pembelian|beli|boros|hemat/) || (q.match(new RegExp(BULAN.join('|'), 'gi')) || []).length > 1) && !ada(/stok|harga/)) {
    const kini = D.budget.kini, m = p.dari && p.dari.slice(0, 7) <= kini ? p.dari.slice(0, 7) : kini, dua = [...q.matchAll(new RegExp('\\b(' + BULAN.join('|') + ')\\b', 'gi'))].map(x => { const n = pad(BULAN.findIndex(b => b.toLowerCase() === x[1].toLowerCase()) + 1), t = +kini.slice(0, 4), a = t + '-' + n; return a > kini ? (t - 1) + '-' + n : a; }).sort(), m0 = dua.length > 1 ? dua[dua.length - 1] : /bulan ini.*bulan (lalu|kemarin)|bulan (lalu|kemarin).*bulan ini/.test(q) ? kini : dua[0] || m, l = dua.length > 1 ? dua[0] : geserBulan(m0, -1), kel = x => { const o = {}; beliSemua().filter(y => y.t.slice(0, 7) === x).forEach(y => o[y.k] = (o[y.k] || 0) + y.n); return o; }, a = kel(m0), b = kel(l), ta = totalBulan(m0), tb = totalBulan(l);
    if (!ta && !tb) return null;
    const d = [...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, b[k] || 0, a[k] || 0, (a[k] || 0) - (b[k] || 0)]).sort((x, y) => Math.abs(y[3]) - Math.abs(x[3])), arah = ta >= tb ? 1 : -1, sebab = d.filter(x => x[3] * arah > 0).slice(0, 3), r = rencanaUtuh(m0), besar = beliSemua().filter(x => x.t.slice(0, 7) === m0).sort((x, y) => y.n - x.n)[0];
    return {teks: `Pembelian ${namaBulan(m0)} ${rp(ta)}, ${tb ? naikTurun(persen(ta, tb)) + ' dari' : 'sedangkan'} ${namaBulan(l)} ${rp(tb)}.`, poin: [sebab.length ? `${arah > 0 ? 'Kenaikan' : 'Penurunan'} terbesar dari ${namaKe(sebab.map(x => `${x[0]} (${rp(Math.abs(x[3]))})`))}` : '', besar ? `Pembelian paling besar: ${besar.s[3]} dari ${besar.s[2]}, ${rp(besar.n)}` : '', r ? `Dibanding rencana ${rp(r)}, ${ta > r ? 'sudah lewat ' + rp(ta - r) : 'masih ada ' + rp(r - ta)}` : '', m0 === kini ? `${namaBulan(kini)} baru berjalan ${+HARI.slice(8)} hari` : ''].filter(Boolean), judul: ['KATEGORI', namaBulan(l).toUpperCase() + ' (TOTAL)', namaBulan(m0).toUpperCase() + ' (TOTAL)', 'SELISIH TOTAL'], baris: d, nama: 'Perbandingan pembelian', menu: 'dash', unduh: p.unduh};
  }
  // cukup atau tidak
  if (kataItem(p).length && ada(/cukup|aman|sampai kapan|bertahan|perlu beli|harus beli|masih ada|tinggal|habis/)) {
    const s = await stokNama(); if (!s) return null;
    const k = perbaikiKata(kataItem(p), [...s.values()].map(x => x.nama)), l = [...s.values()].filter(x => cocokNama(x.nama, k)); if (!l.length) return null;
    const bt = D1 ? butuh() : [], mn = D1 ? new Map(D.stok.min.map(x => [T(x.s[3]), x.n])) : new Map(), jd = D1 ? jadwal() : [], kini = D1 ? D.budget.kini : '';
    const r = l.map(x => { const b = bt.filter(y => T(y.s[2]) === T(x.nama)), q1 = f => jumlahKan(b.filter(f), y => +y.s[3] || 0), j = jd.filter(y => T(y.s[4]) === T(x.nama)).sort((a, z) => a.t < z.t ? -1 : 1)[0], q2 = q1(y => y.t.slice(0, 7) <= geserBulan(kini || HARI.slice(0, 7), 1)), m = mn.get(T(x.nama)); return {x: x, m: m, j: j, q: q2, kurang: x.n <= 0 || m < 0 || q2 > 0}; }).filter(x => x.x.n !== 0 || x.q || x.j).sort((a, z) => z.kurang - a.kurang || a.x.n - z.x.n);
    if (!r.length) return {teks: `${l[0].nama}: stoknya 0 dan belum ada jadwal pemakaian.`, menu: 'dash'};
    const a = r[0], n = r.filter(x => x.kurang).length;
    return {teks: r.length === 1 ? `${a.x.nama}: stok ${num(a.x.n)} ${a.x.sat}. ${a.kurang ? 'Belum aman, sebaiknya dibeli' : 'Masih cukup'}${a.m < 0 ? `, karena kurang ${num(-a.m)} dari minimum` : a.q ? `, karena masih perlu ${num(a.q)} lagi sampai bulan depan` : ''}${a.j ? `. Jadwal ganti terdekat ${a.j.s[0]} tanggal ${tgl(a.j.t)}` : ''}.` : n ? `${num(n)} dari ${num(r.length)} barang yang cocok belum aman. Yang paling perlu: ${namaKe(r.filter(x => x.kurang).slice(0, 3).map(x => `${x.x.nama} (stok ${num(x.x.n)})`))}.` : `Aman. ${num(r.length)} barang yang cocok stoknya masih cukup.`, judul: ['NAMA ITEM', 'STOK', 'SATUAN', 'SELISIH DENGAN MINIMUM', 'PERLU DIBELI', 'JADWAL GANTI TERDEKAT'], baris: r.map(x => [x.x.nama, x.x.n, x.x.sat, x.m === undefined ? '-' : x.m, x.q, x.j ? 'D:' + x.j.t : '-']), nama: 'Kecukupan stok', menu: 'dash', unduh: p.unduh};
  }
  // harga dan supplier terbaik
  if (D1 && kataItem(p).length && ada(/harga|murah|mahal|supplier|beli (di )?mana|naik|turun/) && !ada(/total|per bulan|riwayat|semua/)) {
    const s = beliSemua().filter(x => typeof x.s[7] === 'number' && x.s[7] > 0), k = perbaikiKata(kataItem(p), s.map(x => x.s[3] + ' ' + x.s[4])), l = s.filter(x => cocokNama(x.s[3] + ' ' + x.s[4], k)).sort((a, z) => a.t < z.t ? 1 : -1); if (!l.length) return null;
    const nm = [...new Set(l.map(x => T(x.s[3])))];
    if (nm.length === 1) { const a = l[0], b = l.find(x => x.s[7] !== a.s[7]), m = l.reduce((x, y) => y.s[7] < x.s[7] ? y : x), sup = new Set(l.map(x => T(x.s[2])));
      return {teks: `${a.s[3]} terakhir dibeli ${tgl(a.t)} dari ${a.s[2]} seharga ${rp(a.s[7])}${b ? `, ${naikTurun(persen(a.s[7], b.s[7]))} dari ${rp(b.s[7])}` : ''}.`, poin: [m.s[7] < a.s[7] ? `Termurah ${rp(m.s[7])} dari ${m.s[2]} (${tgl(m.t)}), lebih hemat ${rp(a.s[7] - m.s[7])} per ${a.s[6] || 'satuan'}. Layak ditanyakan lagi sebelum membeli.` : l.length > 1 ? 'Harga terakhir itu juga yang termurah.' : '', sup.size === 1 ? 'Baru pernah dibeli dari satu supplier, jadi sebaiknya minta pembanding.' : `Pernah dibeli dari ${num(sup.size)} supplier.`].filter(Boolean), judul: D.budget.judulBelanja, baris: S(l), nama: 'Riwayat harga', menu: tampilMenu('harga') ? 'harga' : 'dash', unduh: p.unduh}; }
    const o = nm.map(n => { const b = l.filter(x => T(x.s[3]) === n), m = b.reduce((x, y) => y.s[7] < x.s[7] ? y : x); return [b[0].s[3], b[0].s[7], b[0].s[2], 'D:' + b[0].t, m.s[7], m.s[2]]; });
    return {teks: `Ada ${num(nm.length)} barang yang cocok. Ini harga terakhir dan harga termurahnya.`, judul: ['NAMA ITEM', 'HARGA TERAKHIR', 'SUPPLIER TERAKHIR', 'TGL TERAKHIR', 'HARGA TERMURAH', 'SUPPLIER TERMURAH'], baris: o, nama: 'Perbandingan harga', menu: 'dash', unduh: p.unduh};
  }
  // keadaan satu unit
  if (D1 && (!p.data || /^(stok|service)$/.test(p.data)) && !p.unduh) {
    const u = [...new Set(jadwal().map(x => x.s[0]))].find(x => (' ' + q.toUpperCase() + ' ').includes(' ' + T(x) + ' ') || (' ' + q.toUpperCase().replace(/\b([A-Z]) ?0?(\d)\b/g, '$1-0$2') + ' ').includes(' ' + T(x) + ' ')), sisa = p.kata.filter(k => u && !T(u).includes(k) && !/^[A-Z]-?\d+$/.test(k));
    if (u && !sisa.length) {
      const j = jadwal().filter(x => x.s[0] === u).sort((a, z) => a.t < z.t ? -1 : 1), lw = j.filter(x => x.t < HARI), dk = j.filter(x => x.t >= HARI && selisih(x.t) <= 30), b = butuh().filter(x => x.s[0] === u && x.t.slice(0, 7) <= geserBulan(D.budget.kini, 1));
      return {teks: `${u}: ${lw.length ? `${num(lw.length)} penggantian sudah lewat jadwal, paling lama ${lw[0].s[4]} (${tgl(lw[0].t)})` : 'tidak ada penggantian yang lewat jadwal'}.`, poin: [dk.length ? `Dalam 30 hari: ${namaKe(dk.slice(0, 4).map(x => `${x.s[4]} ${tgl(x.t)}`))}` : 'Tidak ada jadwal ganti dalam 30 hari', b.length ? `Biaya yang perlu disiapkan sampai bulan depan ${rp(jumlahKan(b, x => x.n))}` : ''].filter(Boolean), judul: D.service.judul, baris: S(j), nama: 'Jadwal ' + u, menu: 'dash'};
    }
  }
  if (p.data === 'keluar' && ada(/belum/) && tampilMenu('keluar')) {
    await muatBarang(); const l = barisKeluar().filter(x => x.sisa > 0), h = l.filter(x => x.t && x.t.slice(0, 10) < HARI).length; if (!l.length) return {teks: 'Semua barang keluar sudah dicatat di PEMAKAIAN.', menu: 'keluar'};
    return {teks: `${num(l.length)} barang keluar belum dicatat di PEMAKAIAN${h ? `, ${num(h)} di antaranya keluar sebelum hari ini` : ''}.`, akhir: tampilMenu('pemakaian') ? 'Pilih kode pakainya di menu PEMAKAIAN, nanti datanya terisi sendiri.' : '', judul: JKL, baris: l.map(x => x.s.map((v, i) => i ? v : v === '-' ? v : v.slice(0, 12))), nama: 'Barang keluar belum dipakai', menu: tampilMenu('pemakaian') ? 'pemakaian' : 'keluar', unduh: p.unduh};
  }
  // stok minus
  if (ada(/kenapa|sebab|penyebab/) && ada(/minus|stok|selisih|beda/) && (tampilMenu('opname') || tampilMenu('keluar'))) {
    await muatBarang(); const k = perbaikiKata(kataItem(p), B.item.map(x => x[1])), m = B.item.filter(x => x[5] < 0 && (!k.length || cocokNama(x[1], k))); if (!m.length) return k.length ? null : {teks: 'Saat ini tidak ada kode pakai yang stoknya minus.', menu: 'opname'};
    const h = new Map(hasilOp().map(x => [T(x.s[0]), x]));
    return {teks: `${num(m.length)} kode pakai stoknya minus. Artinya QTY yang dicatat keluar atau dipakai lebih banyak daripada QTY belinya.`, poin: ['Biasanya karena KODE PAKAI salah pilih saat mengisi PEMAKAIAN, QTY salah ketik, atau pembeliannya belum dicatat', 'Cocokkan dengan kode pakai lain untuk barang yang sama, lalu hitung fisiknya di STOCK OPNAME'], judul: ['KODE PAKAI', 'NAMA SPAREPARTS', 'STOK', 'SATUAN', 'STOK MENURUT OPNAME'], baris: m.sort((a, z) => a[5] - z[5]).map(x => [x[0], x[1], x[5], x[4], h.has(T(x[0])) ? h.get(T(x[0])).s[7] : '-']), nama: 'Stok minus', menu: 'opname', unduh: p.unduh};
  }
  return null;
}
/* Ringkasan angka untuk Claude (hanya dipakai bila kunci API diisi), dari data yang memang boleh dilihat akun ini. */
function ringkasData() {
  const o = [], baris = (j, l) => l.length && o.push(j + ':\n' + l.join('\n')), v = x => typeof x === 'string' && x.startsWith('D:') ? x.slice(2, 12) : x;
  if (tampilMenu('dash') && D) {
    const kini = D.budget.kini, t = terlambat();
    baris('Pembelian per bulan (rupiah)', Array.from({length: 6}, (_, i) => geserBulan(kini, i - 5)).map(m => `${m}: ${Math.round(totalBulan(m))}` + (rencanaUtuh(m) ? `, rencana ${Math.round(rencanaUtuh(m))}` : '')));
    [geserBulan(kini, -1), kini].forEach(m => { const k = {}, s = {}; beliSemua().filter(x => x.t.slice(0, 7) === m).forEach(x => { k[x.k] = (k[x.k] || 0) + x.n; s[x.s[2]] = (s[x.s[2]] || 0) + x.n; }); const u = z => Object.entries(z).sort((a, b) => b[1] - a[1]).slice(0, 10).map(x => `${x[0]} ${Math.round(x[1])}`).join('; '); baris('Pembelian ' + m, [`kategori: ${u(k)}`, `supplier: ${u(s)}`]); });
    baris('Kurang dari minimum stok, urut dari yang paling mendesak (nama | kurang | jadwal ganti terdekat | unit | harga terakhir | supplier terakhir)', perluBeli().slice(0, 40).map(x => [x.nama, x.kurang + ' ' + x.sat, x.b ? x.b.t : '-', x.b ? x.b.u : '-', x.a ? Math.round(x.a.h) : '-', x.a ? x.a.sup : '-'].join(' | ')));
    baris(`Service lewat jadwal: ${t.length} (unit | item | tanggal)`, t.slice(0, 25).map(x => [x.s[0], x.s[4], x.t].join(' | ')));
    baris('Kebutuhan budget per bulan', [kini, geserBulan(kini, 1)].map(m => { const b = butuh().filter(x => x.t.slice(0, 7) === m); return `${m}: ${b.length} item, ${Math.round(jumlahKan(b, x => x.n))}`; }));
    baris('DEADSTOCK', [`${D.stok.dead.length} barang, nilai ${Math.round(jumlahKan(D.stok.dead, beliDead))}. Terbesar: ` + [...D.stok.dead].sort((a, z) => beliDead(z) - beliDead(a)).slice(0, 8).map(x => `${x.s[3]} ${Math.round(beliDead(x))}`).join('; ')]);
  }
  if (bolehAs('po') && po.daftar) baris('Purchase Order menunggu approval', po.daftar.filter(x => x.status === 'MENUNGGU').slice(0, 15).map(x => `${x.nomor} | ${x.suplier} | ${Math.round(x.total)} | diajukan ${x.oleh}`));
  if (B && bolehAs('opname')) baris('Selisih stock opname (nama | akhir opname | sistem | selisih)', hasilOp().filter(x => x.n).slice(0, 20).map(x => [x.s[1], x.s[7], x.s[8], x.n].join(' | ')));
  if (B && bolehAs('keluar')) baris('Barang keluar belum dicatat di pemakaian (nama | sisa | tanggal)', B.keluar.filter(x => x[3] > 0).slice(-20).map(x => [(itemB(x[1]) || [])[1] || x[1], x[3], x[4].slice(0, 10)].join(' | ')));
  return o.map(v).join('\n\n');
}
const hasilTeks = h => [h.judul.join(' | '), ...h.baris.slice(0, 80).map(b => b.map(x => typeof x === 'string' && x.startsWith('D:') ? x.slice(2) : x).join(' | ')), h.baris.length > 80 ? `(80 dari ${h.baris.length} baris)` : '', h.teks].join('\n');
/* ---- Asisten: pertanyaan diterjemahkan menjadi perintah, lalu dicari di data yang sudah boleh dilihat akun ini ---- */
const ROBOT = '<svg class="rbt" viewBox="0 0 64 64" aria-hidden="true"><g class="rb-n"><path d="M32 12V6" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle class="rb-l" cx="32" cy="5" r="3.6" fill="#ffc21a"/><g class="rb-t"><path d="M52 40q8-3 7-12" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><circle cx="59" cy="26" r="4" fill="#ffc21a"/></g><path d="M12 40q-7 3-6 10" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><rect x="19" y="38" width="26" height="20" rx="8" fill="#dfe9ff"/><rect x="27" y="44" width="10" height="7" rx="2.5" fill="#19a7e0"/><rect x="11" y="12" width="42" height="28" rx="12" fill="#fff"/><rect x="16" y="17" width="32" height="18" rx="9" fill="#0b2a5b"/><g class="rb-m" fill="#6fe3ff"><rect x="22" y="21.5" width="5.5" height="8" rx="2.75"/><rect x="36.5" y="21.5" width="5.5" height="8" rx="2.75"/></g><path d="M28.5 31.2q3.5 2.4 7 0" fill="none" stroke="#6fe3ff" stroke-width="1.8" stroke-linecap="round"/></g></svg>';
const as = {isi: [], lalu: null, p: null, tahan: null, berkas: [], sibuk: false};
const cariJudul = (j, re) => j.findIndex(x => re.test(x));
/* Satu bentuk untuk semua data: t tanggal, v angka utama, g kelompok, s isi baris. */
const DATA = {
  pembelian: {nama: 'Pembelian', menu: 'dash', uang: 1, v: 'TOTAL', ambil: () => { const j = D.budget.judulBelanja; return {judul: j, b: [...D.budget.baris.filter(x => x.t.slice(0, 7) < D.budget.kini), ...(D.budget.beli || [])].map(x => ({t: x.t, v: x.n, s: x.s, g: {supplier: x.s[2], item: x.s[3], kategori: x.k}}))}; }},
  budget: {nama: 'Rencana budget', menu: 'dash', uang: 1, v: 'TOTAL', ambil: () => ({judul: D.budget.judul, b: D.budget.baris.filter(x => x.t.slice(0, 7) >= D.budget.kini).map(x => ({t: x.t, v: x.n, s: x.s, g: {unit: x.s[0], item: x.s[2], kategori: x.k}}))})},
  minimum: {nama: 'Selisih minimum stock', menu: 'dash', v: 'SELISIH', diam: 1, ambil: () => ({judul: D.stok.judulMin, b: D.stok.min.map(x => ({t: '', v: x.n, s: x.s, g: {item: x.s[3]}}))})},
  deadstock: {nama: 'DEADSTOCK', menu: 'dash', uang: 1, v: 'TOTAL BELI', ambil: () => ({judul: D.stok.judulDead, b: D.stok.dead.map(x => ({t: '', v: beliDead(x), s: x.s, g: {item: x.s[3], kategori: x.k}}))})},
  service: {nama: 'Jadwal service', menu: 'dash', ambil: () => jadwalAs(D.service.service)},
  nonservice: {nama: 'Jadwal penggantian non service', menu: 'dash', ambil: () => jadwalAs(D.service.non)},
  kepatuhan: {nama: 'Kepatuhan service', menu: 'dash', ambil: () => { const j = D.kepatuhan.judul, r = j.indexOf('REALISASI'); return {judul: j, b: D.kepatuhan.baris.map(x => ({t: '', s: x.s, g: {unit: x.s[0], status: x.s[r]}}))}; }},
  stok: {nama: 'Sisa stok', menu: 'stok', v: 'STOK', ambil: async () => { if (!A) pasang('acuan', await api('getAcuan', false)); const o = {};
    A.baris.forEach(x => { const k = T(x[0]) + '|' + T(x[1]), y = o[k] = o[k] || {t: '', n: 0, x: x}; y.n += x[4]; if (x[2] >= y.t) { y.t = x[2]; y.x = x; } });
    return {judul: ['NAMA ITEM', 'PART NUMBER', 'STOK', 'HARGA TERAKHIR', 'TGL BELI TERAKHIR'], b: Object.values(o).map(y => ({t: '', v: bulat(y.n), s: [y.x[0], y.x[1], bulat(y.n), y.x[3], y.t ? 'D:' + y.t : ''], g: {item: y.x[0]}}))}; }},
  kmhm: {nama: 'KM/HM harian', menu: 'harian', v: 'PEMAKAIAN', ambil: async () => { await ambilKM(); return {judul: ['TANGGAL', 'NO. UNIT', 'JENIS', 'SATUAN', 'KM/HM', 'PEMAKAIAN'], b: KM.unit.flatMap(x => pakaiUnit(x.u).map(y => ({t: y.t, v: y.p || 0, s: ['D:' + y.t, x.u, x.jenis, x.satuan, y.n, y.p === null ? '' : y.p], g: {unit: x.u, kategori: x.jenis}})))}; }},
  rencana: {nama: 'Rencana kerja', menu: 'harian', v: 'TOTAL KM/HM', ambil: async () => { await ambilKM(); return {judul: ['BULAN', 'NO. UNIT', 'JENIS', 'SATUAN', 'TOTAL DAY', 'TOTAL KM/HM'], b: Object.keys(KM.rencana.isi).sort().flatMap(m => KM.unit.filter(x => KM.rencana.isi[m][T(x.u)]).map(x => { const r = KM.rencana.isi[m][T(x.u)]; return {t: m + '-01', v: +r[1] || 0, s: [namaBulan(m), x.u, x.jenis, x.satuan, r[0], r[1]], g: {unit: x.u, kategori: x.jenis}}; }))}; }},
  keluar: {nama: 'Barang keluar', menu: 'keluar', v: 'QTY', ambil: async () => { await muatBarang(); return {judul: JKL, b: barisKeluar().map(x => ({t: x.t.slice(0, 10), v: x.qty, s: [x.t ? 'D:' + x.t.slice(0, 10) : '-', ...x.s.slice(1)], g: {item: x.s[1], status: x.sisa ? 'BELUM DIPAKAI' : 'SUDAH DIPAKAI'}}))}; }},
  opname: {nama: 'Hasil stock opname', menu: 'opname', v: 'SELISIH', diam: 1, ambil: async () => { await muatBarang(); return {judul: JOP, b: hasilOp().map(x => ({t: x.t.slice(0, 10), v: x.n, s: x.s, g: {item: x.s[1]}}))}; }},
  biaya: {nama: 'Biaya dan jasa', menu: 'pembelian', uang: 1, v: 'TOTAL', ambil: async () => { if (!po.awal) pasang('po', await api('awalPO')); const R = po.awal.resume || {judul: [], jasa: []}; return {judul: R.judul, b: R.jasa.map(x => ({t: x.t, v: x.n, s: x.s, g: {supplier: x.s[2], item: x.s[3], kategori: x.k}}))}; }},
  po: {nama: 'Purchase Order', menu: 'pembelian', uang: 1, v: 'GRAND TOTAL', ambil: async () => { if (!po.daftar) await muatDaftar(); return {judul: JPO, b: barisPO(po.daftar).map((s, i) => ({t: s[1].slice(2), v: s[3], s: s, g: {supplier: s[2], status: s[6]}}))}; }},
  pemakaian: {nama: 'Pemakaian sparepart', menu: 'pemakaian', ambil: async p => { const r = await api('cariPemakaian', {kata: p.kata, dari: p.dari, sampai: p.sampai}); return {judul: r.judul, asing: r.asing, jumlah: r.jumlah, b: r.baris.map(x => ({t: x.t, s: x.s, g: {unit: x.s[1], item: x.s[5], kategori: x.s[8]}}))}; }}
};
const BOLEH_AS = {stok: ['stok', 'harga'], kmhm: ['harian', 'dash'], rencana: ['harian', 'dash'], keluar: ['keluar'], opname: ['opname'], biaya: ['pembelian', 'approval'], po: ['pembelian', 'approval'], pemakaian: ['pemakaian', 'dash']};
const bolehAs = k => (BOLEH_AS[k] || ['dash']).some(tampilMenu);
async function ambilKM() { if (!KM) pasang('harian', await api('getHarian', false)); }
const jadwalAs = b => ({judul: D.service.judul, b: b.map(x => ({t: x.t, s: x.s, g: {unit: x.s[0], item: x.s[4]}}))});
const teksBaris = b => T(b.s.map(v => String(v).startsWith('D:') ? '' : v).join(' ') + ' ' + (b.g.kategori || ''));
/* Pembaca pertanyaan tanpa AI: cukup dari kata kuncinya. */
const NAMA_DATA = [['biaya', /\bjasa\b|ongkir|biaya (kirim|bubut|las|tambal|transfer|bongkar|poles)|(tambal ban|bubut)/], ['opname', /opname|stok fisik/], ['keluar', /barang keluar|barang yang keluar/], ['pemakaian', /pemakaian|pemasangan|dipasang|terpasang|riwayat ganti|pernah ganti|\bdipakai\b/], ['kmhm', /km\/?hm|\bkm\b|\bhm\b|kilometer|jam kerja/], ['rencana', /rencana kerja/], ['po', /purchase order|\bpo\b/], ['kepatuhan', /kepatuhan|patuh/], ['nonservice', /non ?-?service/], ['service', /service|servis/],
  ['deadstock', /dead ?stoc?k|barang mati/], ['minimum', /minimum|kurang|perlu dibeli|menipis|hampir habis/], ['budget', /budget|anggaran|jadwal penggantian/], ['pembelian', /beli|belanja|pengeluaran|supplier|suplier|harga|mahal|murah/], ['stok', /stoc?k|sisa/]];
const KATA_UMUM = new Set('beda berbeda lebih urutkan tadi saya aku mau ingin cari carikan mencari tampilkan lihat lihatkan tolong minta buat buatkan unduh unduhkan download file excel data daftar semua yang di ke dari sampai dan atau dengan untuk pada ada apa apakah berapa mana siapa kapan total jumlah nilai rekap laporan ini itu bulan tahun hari minggu lalu depan kemarin terakhir terbaru terlama terbesar terkecil terbanyak termahal termurah tertinggi terendah paling banyak besar kecil mahal murah teratas top per setiap tiap menurut berdasarkan item barang sparepart unit kategori supplier suplier status stok stock sisa pembelian beli dibeli belanja pengeluaran harga pemakaian pemasangan dipasang terpasang dipakai riwayat pernah ganti penggantian jadwal service servis non nonservice budget anggaran rencana kerja kepatuhan patuh deadstock dead minimum minus kurang perlu menipis hampir habis purchase order po km hm km/hm kilometer jam sudah belum lewat terlambat batas bantu web nya dong ya tersedia masih saja actual aktual realisasi hasil opname fisik selisih keluar gimana kenapa sebab penyebab bandingkan dibandingkan perbandingan banding vs naik turun cukup aman harus wajib mesti sebaiknya bagusnya butuh pesan prioritas rekomendasi saran mendesak urgent kondisi keadaan situasi ringkasan ringkas rangkum penting perhatian tidak juga sama lagi coba kasih sekarang kalau terus banget tapi karena bisa sih kok nih tuh deh lah kan biaya boros hemat tinggal bertahan pakai banyaknya perkiraan kira kira-kira hai halo kak pak bu bang mas mbak min admin punya kita kami kamu anda dulu nanti besok siap siapkan info informasi tentang soal mengenai cocok sesuai paling tolongnya mohon jadi supaya biar gudang tersisa murah jasa menunggu disetujui perhatikan yaitu misal misalnya jangan input catat simpan masukkan upload gede kosong oke ok'.split(' '));
function bacaTanya(t) {
  const q = ' ' + t.toLowerCase().replace(/[?!,;"]/g, ' ').replace(/\s+/g, ' ') + ' ', p = {jenis: 'data', data: '', kata: [], dari: null, sampai: null, kelompok: 'tidak', urut: 'tidak', batas: null, angka: 'semua', unduh: /unduh|download|excel|\bfile\b/.test(q), menu: 'tidak', pesan: ''}, m0 = HARI.slice(0, 7);
  let sisa = q;
  const bln = (a, b) => { p.dari = a + '-01'; p.sampai = b + '-31'; }, geserHari = n => new Date(Date.parse(HARI) + n * 864e5).toISOString().slice(0, 10);
  if (/\bcara(nya)?\b|menu apa|gimana (input|isi|buat|cetak|upload|unduh|pakai|bikin)/.test(q)) p.jenis = 'bantuan';
  const nb = q.match(/(\d+) bulan terakhir/), nm = BULAN.findIndex(b => new RegExp('\\b(' + b.toLowerCase() + '|' + b.slice(0, 3).toLowerCase() + ')\\b').test(q)), th = q.match(/\b(20\d\d)\b/);
  if (nb) { bln(geserBulan(m0, 1 - nb[1]), m0); sisa = sisa.replace(nb[0], ' '); }
  else if (nm >= 0) { const m = (th ? th[1] : HARI.slice(0, 4)) + '-' + pad(nm + 1); bln(m, m); sisa = sisa.replace(new RegExp('\\b(' + BULAN.map(b => b.toLowerCase() + '|' + b.slice(0, 3).toLowerCase()).join('|') + ')\\b', 'g'), ' '); }
  else if (/bulan ini/.test(q)) bln(m0, m0); else if (/bulan (lalu|kemarin)/.test(q)) bln(geserBulan(m0, -1), geserBulan(m0, -1)); else if (/bulan depan/.test(q)) bln(geserBulan(m0, 1), geserBulan(m0, 1));
  else if (/hari ini/.test(q)) p.dari = p.sampai = HARI; else if (/kemarin/.test(q)) p.dari = p.sampai = geserHari(-1); else if (/minggu ini/.test(q)) { p.dari = geserHari(-6); p.sampai = HARI; }
  else if (/tahun ini/.test(q)) { p.dari = HARI.slice(0, 4) + '-01-01'; p.sampai = HARI.slice(0, 4) + '-12-31'; } else if (th) { p.dari = th[1] + '-01-01'; p.sampai = th[1] + '-12-31'; }
  if (th) sisa = sisa.replace(th[1], ' ');
  const top = q.match(/\b(\d{1,3}) (item|unit|supplier|barang)? ?(teratas|terbesar|terbanyak|termahal|terkecil|terbaru)/) || q.match(/top (\d{1,3})/); if (top) { p.batas = +top[1]; sisa = sisa.replace(top[1], ' '); }
  p.data = (NAMA_DATA.find(x => x[1].test(q)) || [''])[0];
  const kl = q.match(/(?:per|tiap|setiap|menurut|berdasarkan) (supplier|suplier|unit|kategori|item|barang|bulan|status)/) || (/paling|ter(besar|banyak|mahal|tinggi)/.test(q) && q.match(/\b(supplier|suplier|unit|kategori)\b/));
  if (kl) p.kelompok = {suplier: 'supplier', barang: 'item'}[kl[1]] || kl[1];
  p.urut = /terkecil|termurah|terendah|paling (kecil|murah|sedikit)/.test(q) ? 'terkecil' : /terbesar|terbanyak|termahal|tertinggi|paling (besar|banyak|mahal)/.test(q) ? 'terbesar' : /terbaru|terakhir/.test(q) && !nb ? 'terbaru' : /terlama/.test(q) ? 'terlama' : 'tidak';
  if (p.data === 'minimum') p.angka = 'minus';
  if (/service|^$/.test(p.data) && /lewat|terlambat/.test(q)) p.sampai = geserHari(-1);
  p.kata = sisa.replace(/\b([a-z]) (\d{1,2})\b/g, '$1-$2').split(' ').map(x => x.replace(/^[.:]+|[.:]+$/g, '').replace(/^(.{3,})nya$/, '$1')).filter(x => x.length > 1 && !KATA_UMUM.has(x)).map(T);
  if (!p.data && p.jenis === 'data' && p.kata.length) { p.data = bolehAs('stok') ? 'stok' : bolehAs('pembelian') ? 'pembelian' : ''; p.tebak = 1; }
  if (p.jenis === 'bantuan') { const [k, x] = BANTUAN.find(b => b[0].test(q)) || [null, ['tidak', 'Tulis apa yang ingin dicari, misalnya nama item, unit, supplier, atau bulannya.']]; p.menu = x[0]; p.pesan = x[1]; }
  return p;
}
const BANTUAN = [[/scan.*(keluar|ambil)|keluar.*scan/, ['keluar', 'Buka BARANG KELUAR, lalu scan barcode barangnya dengan alat scan atau tekan Kamera. Semua hasil scan masuk ke draft. Periksa QTY, lalu tekan Finish.']], [/scan|kamera/, ['keluar', 'Alat scan langsung bisa dipakai di BARANG KELUAR dan STOCK OPNAME, tinggal scan berurutan. Tanpa alat, tekan tombol Kamera lalu arahkan ke barcode, atau upload fotonya.']], [/(upload|unggah).*excel|excel.*(stok|opname)|pemutihan|selisih/, ['opname', 'Buka STOCK OPNAME lalu upload Excel yang kolom STOK AKHIR-nya sudah diisi. Periksa selisihnya, lalu simpan.']], [/opname|barcode/, ['opname', 'Cetak barcode di STOCK OPNAME lalu tempel di barangnya. Saat opname, scan labelnya satu per satu dengan alat scan atau tombol Kamera. Satu label dihitung sekali dalam sehari, lalu tekan Finish.']], [/keluar/, ['keluar', 'Upload foto barcode barangnya, periksa QTY, lalu tekan Finish. Bisa juga kirim fotonya ke saya dengan tulisan "barang keluar".']], [/approv|setuju/, ['approval', 'Buka APPROVAL, pilih Purchase Order yang menunggu, lalu setujui atau tolak.']], [/purchase order|\bpo\b/, ['pembelian', 'Isi data PO, lengkapi lampiran stok dan perbandingan harga, lalu ajukan.']], [/km|hm|rencana kerja/, ['harian', 'Pilih tanggal, isi unit yang ada angkanya saja, lalu tekan Finish.']], [/pakai|pasang/, ['pemakaian', 'Isi semua kolom pemakaian, lalu tekan Finish.']], [/harga/, ['harga', 'Pilih item, isi harga pembanding dan qty, lalu tekan Unduh PDF.']], [/stoc?k/, ['stok', 'Pilih item dan isi qty, lalu tekan Unduh PDF.']], [/beli/, ['beli', 'Isi semua kolom pembelian, lalu tekan Finish.']], [/unduh|download|excel/, ['tidak', 'Tekan tombol Unduh Excel di kanan atas menu, atau tulis data yang ingin diunduh di sini.']], [/password|akun/, ['akun', 'Password diganti oleh admin di menu AKUN.']]];
const JKEL = {supplier: 'SUPPLIER', unit: 'NO. UNIT', kategori: 'KATEGORI', item: 'NAMA ITEM', bulan: 'BULAN', status: 'STATUS'};
async function jalankan(p, ai) {
  if (p.jenis === 'bantuan') return {teks: p.pesan, menu: p.menu};
  const d = Object.hasOwn(DATA, p.data) ? DATA[p.data] : null;
  if (!d) return {teks: 'Saya belum yakin maksudnya. Boleh sebutkan nama barang, unit, atau supplier-nya? Contohnya seperti ini:', contoh: 1};
  if (!bolehAs(p.data)) return {teks: `Akun Anda tidak punya akses ke data ${d.nama}.`};
  if ((BOLEH_AS[p.data] || ['dash']).join() === 'dash' && !D) await muat();
  if (!D && !BOLEH_AS[p.data]) throw new Error('Data belum siap. Coba lagi.');
  const r = await d.ambil(p); let b = r.b; const asing = r.asing || [], arti = [];
  if (!b.length && p.data !== 'pemakaian') return {teks: `Belum ada data ${d.nama}.`, menu: d.menu};
  if (p.data !== 'pemakaian') {
    if (b.some(x => x.t)) b = b.filter(x => (!p.dari || x.t.slice(0, 10) >= p.dari) && (!p.sampai || x.t.slice(0, 10) <= p.sampai));
    const semua = b.map(x => [x, teksBaris(x)]); let s = semua, kosa = null;
    (p.kata || []).slice(0, 8).map(T).forEach(k => { let w = s.filter(x => awalKata(x[1], k)); if (!w.length) w = s.filter(x => x[1].includes(k)); if (!w.length) { kosa = kosa || new Set(semua.flatMap(x => x[1].split(/[^A-Z0-9]+/).filter(y => y.length > 3))); const m = mirip(k, kosa); if (m && (w = s.filter(x => x[1].includes(m))).length) arti.push(`"${k.toLowerCase()}" saya artikan ${m}`); } if (w.length) s = w; else asing.push(k); });
    b = s.map(x => x[0]);
    if ((p.kata || []).length && asing.length === p.kata.length) b = [];      // tidak ada satu kata pun yang cocok
  } else if ((p.kata || []).length && asing.length === p.kata.length) b = [];
  if (d.v && p.angka !== 'semua') b = b.filter(x => p.angka === 'minus' ? x.v < 0 : p.angka === 'nol' ? x.v === 0 : x.v > 0);
  const kur = v => d.uang ? rp(v) : num(bulat(v)), tak = asing.length ? ` Tidak ditemukan: ${asing.join(', ')}.` : '';
  if (!b.length && p.tebak) return {teks: `Saya belum menemukan "${p.kata.join(' ').toLowerCase()}" di web ini. Boleh sebutkan nama barang, unit, atau supplier-nya? Contohnya seperti ini:`, contoh: 1};
  if (!b.length) return {teks: `Tidak ada data ${d.nama} yang cocok.${tak}`, menu: d.menu};
  const jml = r.jumlah > b.length && p.data === 'pemakaian' ? r.jumlah : b.length, tot = d.v && !d.diam ? jumlahKan(b, x => x.v || 0) : null;
  let judul = r.judul, baris, urut = p.urut === 'tidak' && p.data === 'stok' ? 'terbesar' : p.urut, kel = JKEL[p.kelompok] && (p.kelompok === 'bulan' ? b.some(x => x.t) : b.some(x => x.g[p.kelompok]));
  if (kel) {
    const o = new Map(); b.forEach(x => { const k = p.kelompok === 'bulan' ? x.t.slice(0, 7) : T(x.g[p.kelompok]) || '-', y = o.get(k) || [k, 0, 0]; y[1]++; y[2] += x.v || 0; o.set(k, y); });
    const i = d.v ? 2 : 1; baris = [...o.values()]; judul = [JKEL[p.kelompok], 'JUMLAH', ...(d.v ? [(d.uang && !/TOTAL/.test(d.v) ? 'TOTAL ' : '') + d.v] : [])];
    baris.sort(p.kelompok === 'bulan' && !/besar|kecil/.test(urut) ? (x, z) => x[0] < z[0] ? -1 : 1 : (x, z) => urut === 'terkecil' ? x[i] - z[i] : z[i] - x[i]);
    baris = baris.map(x => [p.kelompok === 'bulan' ? namaBulan(x[0]) : x[0], x[1], ...(d.v ? [bulat(x[2])] : [])]);
  } else {
    const u = {terbesar: (x, z) => z.v - x.v, terkecil: (x, z) => x.v - z.v, terbaru: (x, z) => x.t < z.t ? 1 : x.t > z.t ? -1 : 0, terlama: (x, z) => x.t < z.t ? -1 : x.t > z.t ? 1 : 0}[urut === 'tidak' && ['pembelian', 'kmhm', 'po'].includes(p.data) ? 'terbaru' : urut];
    if (u && (d.v || !/besar|kecil/.test(urut))) b = [...b].sort(u); baris = b.map(x => x.s);
  }
  if (p.batas > 0) baris = baris.slice(0, p.batas);
  const masa = p.dari && b.some(x => x.t) ? p.dari === p.sampai ? ' tanggal ' + tgl(p.dari) : p.dari.slice(0, 7) === String(p.sampai).slice(0, 7) ? ' bulan ' + namaBulan(p.dari.slice(0, 7)) : '' : '';
  return {teks: `${d.nama}${masa}: ${num(jml)} baris${tot === null ? '' : `, total ${kur(tot)}`}.${kel && (p.kelompok !== 'bulan' || /besar|kecil/.test(urut)) ? ` ${urut === 'terkecil' ? 'Terkecil' : 'Teratas'}: ${baris[0][0]}, ${d.v ? kur(baris[0][2]) : num(baris[0][1]) + ' kali'}.` : ''}${tak}${arti.length ? ` Kata ${arti.join(', ')}.` : ''}`, judul: judul, baris: baris, nama: namaBersih(d.nama + masa), menu: d.menu, unduh: p.unduh, potong: jml > b.length};
}
const CONTOH = [['keluar', 'Filter oli sisa berapa?'], ['keluar', 'Terakhir barang keluar kapan?'], ['budget', 'Ada yang perlu diperhatikan hari ini?'], ['minimum', 'Barang apa yang harus dibeli dulu?'], ['pembelian', 'Kenapa pembelian bulan ini beda dari bulan lalu?'], ['budget', 'Oli mesin habis kapan dan kapan beli lagi?'], ['budget', 'Cari unit yang terlambat service, lalu barangnya apa saja, lalu yang stoknya tidak cukup'], ['stok', 'Stok filter oli masih cukup?'], ['service', 'Unit yang terlambat service'], ['budget', 'Unduh budget bulan depan'], ['po', 'Purchase Order bulan ini'], ['pemakaian', 'Riwayat pemakaian bulan ini per unit']];
const contohAs = () => `<div class="cth">${CONTOH.filter(x => bolehAs(x[0])).slice(0, 6).map(x => `<button type="button" data-cth>${x[1]}</button>`).join('')}</div>`;
const tabelAs = x => { const n = x.baris ? Math.min(x.maks || 10, x.baris.length) : 0; return n ? `<div class="tw ${x.rapat ? 'rpt' : ''}"><table><thead><tr>${x.judul.map((j, i) => `<th class="${x.rapat && i ? 'n' : ''}">${esc(j)}</th>`).join('')}</tr></thead><tbody>${x.baris.slice(0, n).map(b => `<tr>${b.map((v, k) => `<td class="${typeof v === 'number' ? 'n' : ''}">${tampil(v, x.judul[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${x.baris.length > n ? `<small style="display:block;margin-top:6px">${n} dari ${num(x.baris.length)} baris</small>` : ''}` : ''; };
function gelembung(x, i) {
  if (x.saya) return `<div class="sy">${esc(x.saya).replace(/\n/g, '<br>')}</div>`;
  if (x.tunggu) return `<div role="status" class="tng">${esc(x.teks || 'Sebentar, saya cek dulu…')}</div>`;
  if (x.bagian) return `<div>${esc(x.teks)}${x.bagian.map((y, k) => `${y.langkah ? `<h5 class="lgk"><i>${k + 1}</i>${esc(y.langkah)}</h5><p>${esc(y.teks)}</p>${(y.poin || []).length ? `<ul>${y.poin.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}` : `<h5>${esc(y.teks)}</h5>`}${tabelAs(y)}`).join('')}${(x.lembar || []).length ? `<div class="akt"><button type="button" class="btn kecil" data-ux="${i}">Unduh Excel</button></div>` : ''}</div>`;
  const n = x.baris ? Math.min(10, x.baris.length) : 0;
  return `<div>${esc(x.teks).replace(/\n/g, '<br>')}${(x.poin || []).length ? `<ul>${x.poin.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}${x.akhir ? `<p>${esc(x.akhir)}</p>` : ''}${x.tujuan ? `<div class="cth">${x.tujuan.map(t => `<button type="button" data-tj="${t}">${TUJUAN[t][0]}</button>`).join('')}</div>` : ''}${x.pilihan ? `<div class="cth">${x.pilihan.map(y => `<button type="button" data-cth data-t="${esc(y[0])}">${esc(y[1])}</button>`).join('')}</div>` : ''}${x.qty ? formQty(x, i) : ''}${tabelAs(x)}${n || (x.menu && tampilMenu(x.menu)) ? `<div class="akt">${x.batal ? `<button type="button" class="btn alt kecil" data-bk="${i}">Batalkan</button>` : ''}${n ? `<button type="button" class="btn kecil" data-ux="${i}">Unduh Excel</button>` : ''}${x.menu && tampilMenu(x.menu) ? `<button type="button" class="btn alt kecil" data-mn="${x.menu}">Buka ${esc(MENU.find(m => m[0] === x.menu)[1])}</button>` : ''}</div>` : ''}${x.contoh ? contohAs() : ''}</div>`;
}
const unduhAs = x => excel(x.nama, x.lembar || [{nama: x.nama.slice(0, 31), judul: x.judul, baris: x.baris}]);
function gAsisten() {
  const w = $('#ass .asi'); if (!w) return;
  w.innerHTML = `<div class="asw"><i class="asv">${ROBOT}</i><h4>Halo ${esc(saya.nama.trim().split(/\s+/)[0])}, saya BLNX</h4><p>Tulis atau ucapkan apa saja soal data di web ini. Pertanyaan bertahap juga bisa.</p>${contohAs()}</div>` + as.isi.map(gelembung).join('');
  w.scrollTop = 1e6; const t = w.lastElementChild; if (as.isi.length && !as.isi[as.isi.length - 1].saya) w.scrollTop = Math.max(0, t.offsetTop - w.offsetTop - 60);
}
/* ---- Foto lewat ASK BLNX: perintahnya menentukan menu, lalu langsung diproses ---- */
const TUJUAN = {keluar: ['BARANG KELUAR', () => tampilMenu('keluar')], pemakaian: ['PEMAKAIAN', () => tampilMenu('pemakaian')], lstok: ['LAMPIRAN STOK PO', () => tampilMenu('pembelian') && boleh('ajukan')], lharga: ['LAMPIRAN PERBANDINGAN HARGA PO', () => tampilMenu('pembelian') && boleh('ajukan')]};
const adaTujuan = () => Object.keys(TUJUAN).filter(k => TUJUAN[k][1]());
function tujuanFoto(q) {
  if (/barang keluar/.test(q)) return 'keluar';
  if (/lampiran|perbandingan|purchase order|\bpo\b/.test(q)) return /harga/.test(q) ? 'lharga' : /stok/.test(q) ? 'lstok' : '';
  if (/pemakaian|dipakai|pasang|copot|\bwo\b|work order/.test(q)) return 'pemakaian';
  if (/keluar|ambil/.test(q)) return 'keluar';
  return '';
}
function balas(h) { if (as.isi.length && as.isi[as.isi.length - 1].tunggu) as.isi[as.isi.length - 1] = h; else as.isi.push(h); if (as.isi.length > 24) as.isi.splice(0, 2); gAsisten(); }
const kabarAs = t => { const e = $('#ass .tng'); if (e) e.textContent = t; };
const tabelKode = l => ({judul: ['NAMA SPAREPARTS', 'PART NUMBER', 'UKURAN', 'ASET', 'KODE PAKAI', 'QTY'], baris: l.map(([k, n]) => { const x = itemB(k); return [x[1], x[2] || '-', x[3] || '-', USAHA[usaha].kode, x[0], n]; })});
/* l: [[kode, qty]]. langsung: QTY-nya sudah disebut pengguna. Selain itu, dan bila melebihi stok, QTY ditanyakan dulu. */
async function prosesKeluar(l, gagal, langsung) {
  if (gagal.length) kl.gagal.push(...gagal);
  const poin = gagal.length ? [`${num(gagal.length)} foto barcodenya tidak terbaca dan sudah saya taruh di BARANG KELUAR.`] : [];
  if (!l.length) return {teks: 'Tidak ada barcode yang terbaca.', poin: poin, menu: 'keluar'};
  if (langsung && l.every(([k, n]) => n > 0 && n <= itemB(k)[5])) return hasilKeluar(l, poin);
  return {teks: 'Berapa QTY yang keluar?', poin: poin, menu: 'keluar', qty: l.map(([k, n]) => { const x = itemB(k); return {k: k, nama: x[1], part: x[2], stok: x[5], sat: x[4], n: num(n)}; })};
}
async function hasilKeluar(l, poin) {
  const id = await simpanKl(l.map(([k, n]) => ({kode: k, qty: n})));
  return {teks: l.length < 4 ? `Sudah dicatat keluar: ${l.map(([k, n]) => `${itemB(k)[1]} ${num(n)} ${itemB(k)[4]}`).join(', ')}.` : `${num(l.length)} barang sudah dicatat keluar.`, poin: poin, ...tabelKode(l), nama: 'Barang keluar', menu: 'keluar', batal: id};
}
const lebihQ = y => keAngka(y.n) > y.stok, ketQ = y => `Stok ${num(y.stok)} ${y.sat}${lebihQ(y) ? ', QTY melebihi stok' : ''}`;
const formQty = (x, i) => `<div class="qas">${x.qty.map((y, j) => `<label><span><b>${esc(y.nama)}</b><small>${esc(y.k)}${y.part ? ' · ' + esc(y.part) : ''}</small><small class="kst${lebihQ(y) ? ' lbhn' : ''}">${esc(ketQ(y))}</small></span><input data-qi="${i}" data-qj="${j}" inputmode="decimal" value="${esc(y.n)}" aria-label="QTY ${esc(y.nama)}"></label>`).join('')}<p class="err" role="alert">${esc(x.salah || '')}</p><div class="akt"><button type="button" class="btn kecil" data-qs="${i}">${x.yakin ? 'Tetap simpan' : 'Simpan'}</button><button type="button" class="btn alt kecil" data-qx="${i}">Batal</button></div></div>`;
function ketikQty(e) {
  const t = e.target; if (!('qj' in t.dataset)) return;
  const x = as.isi[+t.dataset.qi], y = x.qty[+t.dataset.qj]; rapiAngka(t); y.n = t.value; t.classList.remove('bad');
  const s = $('.kst', t.closest('label')); s.textContent = ketQ(y); s.classList.toggle('lbhn', lebihQ(y));
  x.yakin = 0; x.salah = ''; const f = t.closest('.qas'); $('.err', f).textContent = ''; $('[data-qs]', f).textContent = 'Simpan';
}
async function simpanQty(i, b) {
  const x = as.isi[i], f = b.closest('.qas'), pesan = s => { x.salah = s; $('.err', f).textContent = s; }; if (!x || !x.qty || as.sibuk) return;
  const kosong = x.qty.filter(y => !(keAngka(y.n) > 0)), lebih = x.qty.filter(lebihQ);
  if (kosong.length) { x.qty.forEach((y, j) => $(`[data-qj="${j}"]`, f).classList.toggle('bad', kosong.includes(y))); return pesan('Isi QTY dulu.'); }
  if (lebih.length && !x.yakin) { x.yakin = 1; b.textContent = 'Tetap simpan'; return pesan('QTY melebihi stok: ' + lebih.map(y => y.nama).join(', ')); }
  as.sibuk = true; b.disabled = true; b.textContent = 'Menyimpan…'; const siapa = saya, pt = usaha;
  try { const h = await hasilKeluar(x.qty.map(y => [y.k, keAngka(y.n)]), x.poin); if (saya !== siapa || usaha !== pt) return; as.isi[as.isi.indexOf(x)] = h; if (page === 'keluar') gDaftarKeluar(); }
  catch (e) { x.salah = e.message; }
  finally { if (saya === siapa && usaha === pt) { as.sibuk = false; gAsisten(); } }
}
async function kirimFoto(l, teks, ke) {
  if (as.sibuk || !l.length) return;
  const q = rapiTanya(teks || ''), t = ke || tujuanFoto(q) || (adaTujuan().length === 1 ? adaTujuan()[0] : ''), siapa = saya, pt = usaha;
  if (!ke) as.isi.push({saya: (teks ? teks + '\n' : '') + `${num(l.length)} foto`});
  if (!t) { as.tahan = {l: l, teks: teks}; return balas({teks: 'Foto ini mau diproses ke mana?', tujuan: adaTujuan()}); }
  if (!TUJUAN[t][1]()) return balas({teks: `Akun Anda tidak punya akses ke ${TUJUAN[t][0]}.`});
  as.sibuk = true; as.isi.push({tunggu: 1, teks: 'Membaca foto…'}); gAsisten();
  let h;
  try {
    if (t === 'keluar') {
      const r = await bacaKode(l, kabarAs); if (!r) return;
      const k = Object.keys(r.kode), n = (q.replace(/\bas-\S+/g, ' ').match(/\b(\d{1,5}(?:[.,]\d+)?)\b/) || [])[1];
      h = await prosesKeluar(k.map(x => [x, k.length === 1 && n ? keAngka(n) || r.kode[x].length : r.kode[x].length]), r.gagal, k.length === 1 && n);
    } else if (t === 'pemakaian') {
      h = {teks: 'Fotonya saya bacakan ke formulir PEMAKAIAN. Periksa isinya, lengkapi yang kosong, lalu tekan Finish.', menu: 'pemakaian'};
      foto = null; buka('pemakaian'); setTimeout(() => { if (saya === siapa) { tutupAsisten(); bacaFoto(l); } }, 900);
    } else {
      const j = t.slice(1), hal = []; for (const f of l) hal.push(...await bacaLampiran(f));
      const lama = Array.isArray(po.f.lampiran[j]) ? po.f.lampiran[j] : []; if (lama.length + hal.length > MAKS_HAL[j]) throw new Error(`${LAMPIRAN[j]} maksimal ${MAKS_HAL[j]} halaman.`);
      if (saya !== siapa || usaha !== pt) return;
      po.f.lampiran[j] = [...lama, ...hal]; po.lihat = null; if (page === 'pembelian' && $('#pof')) { gLampiran(); gLihatPO(); }
      h = {teks: `${num(hal.length)} halaman sudah masuk ke ${LAMPIRAN[j]} pada Purchase Order yang sedang diisi.`, menu: 'pembelian'};
    }
  } catch (e) { h = {teks: e.message || 'Foto tidak bisa diproses.'}; }
  finally { if (saya === siapa && usaha === pt) as.sibuk = false; }
  if (saya !== siapa || usaha !== pt) return;
  balas(h); if (t !== 'pemakaian' && page === t) buka(t);
}
/* Perintah tertulis: "catat keluar AS-7-WLN811-BA 2". */
async function perintahKeluar(q, suara) {
  if (!tampilMenu('keluar') || !/keluar/.test(q) || !/\b(input|catat|simpan|masukkan|upload|proses|tambah\w*|keluarkan)\b/.test(q)) return null;
  const l = {}; let pas = true; await muatBarang();
  for (const m of q.matchAll(/(as-\d+-wln\d+-b[ae])(?:\s*(?:=|:|x|qty|sebanyak|jumlah)?\s*(\d+(?:,\d+)?)(?![\d-]))?/g)) { const x = itemB(m[1]); if (!x) return {teks: `Kode pakai ${m[1].toUpperCase()} tidak ada di data ${USAHA[usaha].kode}.`}; if (!m[2]) pas = false; l[x[0]] = (l[x[0]] || 0) + (keAngka(m[2]) || 1); }
  return Object.keys(l).length ? prosesKeluar(Object.entries(l), [], pas && !suara) : null;
}
/* ---- Perintah BLNX: buka menu, catat barang keluar, isi KM/HM. Yang menyimpan data selalu diperiksa dulu. ---- */
const TUJU_MENU = [['dash', /^(dashboard|dasbor|beranda|halaman utama)$/], ['pembelian', /^(purchase order|po)$/], ['approval', /^(approval|persetujuan|approve)$/], ['beli', /^pembelian$/], ['pembelian', /^pembelian$/], ['keluar', /^(barang keluar|pengeluaran barang)$/], ['pemakaian', /^(pemakaian|pemasangan)$/], ['opname', /^((cetak |print )?barcode|(hasil )?(stoc?k )?opname|so)$/], ['harian', /^((km ?\/? ?hm|hm|km|kilometer)( harian)?|rencana kerja)$/], ['harga', /^perbandingan harga$/], ['stok', /^perbandingan stoc?k$/], ['akun', /^akun$/]];
async function perintah(t, suara) {
  const s = t.toLowerCase().replace(/[.!?]+$/, '').replace(/^(hai |halo |oke |ok )?(blnx|ask blnx)[, ]+/, '').replace(/^(tolong|coba|mohon|minta) /, '').trim();
  let m = s.match(/^(?:buka(?:kan)?|pindah(?: ke)?|pergi ke|masuk(?: ke)?|ke) (?:menu |halaman )?(.+)$/);
  if (m) { const k = TUJU_MENU.filter(x => x[1].test(m[1].trim())).map(x => x[0]), id = k.find(tampilMenu); if (id) { if (id === 'opname') op.tab = /barcode/.test(m[1]) ? 'label' : /hasil/.test(m[1]) ? 'hasil' : 'hitung'; buka(id); if (innerWidth < 860) setTimeout(tutupAsisten, 400); return {teks: `${MENU.find(x => x[0] === id)[1]} sudah saya buka.`}; } if (k.length) return {teks: `Akun Anda tidak punya akses ke ${MENU.find(x => x[0] === k[0])[1]}.`}; }
  if (/^(setujui|approve|acc|tolak)\b/.test(s)) return {teks: 'Persetujuan Purchase Order tetap dilakukan langsung di menu APPROVAL.', menu: 'approval'};
  m = s.match(/^(?:isi|input|catat|masukkan|update|simpan) (?:km ?\/? ?hm|km|hm)(?: harian)? (?:unit )?(.+?)(?: (?:jadi|adalah|sekarang|=))? (\d[\d.]*(?:,\d+)?)$/);
  if (m && tampilMenu('harian') && boleh('km')) { await ambilKM(); const u = unitTanya(rapiTanya(m[1]), KM.unit.map(x => x.u))[0], x = KM.unit.find(y => y.u === u), n = keAngka(m[2]); if (x && n !== null) { hr.mode = 'harian'; hr.isi[u] = String(n).replace('.', ','); buka('harian'); return {teks: `${u} ${num(n)} ${x.satuan} sudah saya isi di KM/HM HARIAN tanggal ${tgl(hr.tgl)}. Periksa dulu, lalu tekan Finish.`, menu: 'harian'}; } }
  return await perintahKeluar(s, suara) || await keluarNama(s);
}
/* "catat barang keluar filter oli 2": dicari dari namanya, kode pakai yang paling lama dibeli didahulukan. */
async function keluarNama(s) {
  if (!tampilMenu('keluar') || !/^(catat|input|keluarkan|simpan|masukkan|ambil|ambilkan)\b/.test(s) || !/keluar|^ambil/.test(s) || /\bas-\d/.test(s)) return null;
  await muatBarang(); const isi = s.replace(/^(catat|input|keluarkan|simpan|masukkan|ambilkan|ambil)( (barang )?keluar)?( barang)?\s*/, '').replace(/\b(sebanyak|jumlahnya?|qty)\b/g, ' ').trim(); if (!isi) return {teks: 'Barang apa yang keluar, dan berapa QTY-nya? Contohnya "catat keluar filter oli 2".'};
  const SAT = '(?:pcs|buah|biji|unit|set|liter|ltr|meter|mtr|kg|botol|pasang)', l = [], poin = [];
  for (const b of isi.split(/\s*,\s*|\s+(?:dan|sama|terus)\s+/).filter(Boolean)) {
    const a = b.match(new RegExp('^(.+?)\\s+(\\d+(?:,\\d+)?)\\s*' + SAT + '?$')) || (x => x && [0, x[2], x[1]])(b.match(new RegExp('^(\\d+(?:,\\d+)?)\\s*' + SAT + '?\\s+(.+)$'))), nama = a ? a[1] : b, n = a ? keAngka(a[2]) : 1;
    const ada = B.item.filter(x => x[5] > 0), w = T(nama).split(/\s+/).filter(x => x.length > 1), k = perbaikiKata(w, ada.map(x => x[1])), cocok = ada.filter(x => cocokNama(x[1] + ' ' + x[2], k)).sort((x, y) => x[6] < y[6] ? -1 : 1), jenis = [...new Set(cocok.map(x => T(x[1])))], tepat = jenis.find(x => x === k.join(' '));
    if (!cocok.length) { const habis = B.item.some(x => cocokNama(x[1] + ' ' + x[2], k)); return {teks: habis ? `Stok ${nama} sudah habis.` : `Saya tidak menemukan barang "${nama}" di stok. Coba sebutkan sebagian namanya saja.`}; }
    if (jenis.length > 1 && !tepat) return {teks: `Ada ${num(jenis.length)} barang yang cocok dengan "${nama}". Yang mana?`, pilihan: jenis.slice(0, 8).map(j => { const c = cocok.filter(x => T(x[1]) === j), x = c.find(y => y[5] >= n) || c[0]; return [`catat keluar ${x[0]} ${String(n).replace('.', ',')}`, `${x[1]}, sisa ${num(bulat(jumlahKan(c, y => y[5])))} ${x[4]}`]; })};
    const c = tepat ? cocok.filter(x => T(x[1]) === tepat) : cocok, x = c.find(y => y[5] >= n) || c[0]; l.push([x[0], n]); if (c.length > 1) poin.push(`${x[1]} punya ${num(c.length)} kode pakai. Saya pilih yang paling lama dibeli, ${x[0]}. Cocokkan dengan labelnya`);
  }
  const h = await prosesKeluar(l, [], false); h.poin = poin; h.teks = 'Periksa dulu. Bila sudah benar, tekan Simpan atau ucapkan "simpan".'; return h;
}
/* Jawaban pendek untuk pertanyaan terakhir BLNX: "simpan", "batal". */
async function jawabanPendek(t) {
  const s = t.toLowerCase().replace(/[.!?,]+/g, '').trim(), i = as.isi.length - 1, x = as.isi[i]; if (!x || as.sibuk) return false;
  const ya = /^(ya|iya|oke|ok|betul|benar|simpan|ya simpan|iya simpan|oke simpan|lanjut|lanjutkan|sudah benar)$/.test(s), tidak = /^(batal|batalkan|tidak|tidak jadi|ga jadi|gak jadi|nggak jadi|jangan|cancel)$/.test(s); if (!ya && !tidak || !x.qty && !(x.batal && tidak)) return false;
  as.isi.push({saya: t}); gAsisten();
  if (x.qty && ya) { await simpanQty(i, $(`[data-qs="${i}"]`)); const h = as.isi[i]; if (h && !h.qty) { as.isi.splice(i, 1); as.isi.push(h); gAsisten(); } else if (h) { as.isi.splice(i, 1); as.isi.push(h); gAsisten(); } bicara((as.isi[as.isi.length - 1] || {}).salah || (as.isi[as.isi.length - 1] || {}).teks); }
  else if (x.qty) { delete x.qty; x.teks = 'Baik, tidak jadi dicatat.'; as.isi.splice(i, 1); as.isi.push(x); gAsisten(); bicara(x.teks); }
  else { const id = x.batal; x.batal = null; try { await batalKl(id); as.isi.push({teks: 'Sudah saya batalkan. Barang keluar tadi dihapus dari daftar.'}); bicara('Sudah saya batalkan.'); } catch (e) { x.batal = id; as.isi.push({teks: e.message}); } gAsisten(); if (page === 'keluar') gDaftarKeluar(); }
  return true;
}
/* ---- Suara: pengenal dan pembaca suara bawaan browser ---- */
const KENAL = window.SpeechRecognition || window.webkitSpeechRecognition, dengar = {r: null, tanya: false};
const bersuara = () => { try { return localStorage.getItem('blnx_suara') !== '0'; } catch (e) { return true; } };
function diamkan() { dengar.tanya = false; if (window.speechSynthesis) speechSynthesis.cancel(); }
function bicara(t) {
  if (!dengar.tanya || !t || !bersuara() || !window.speechSynthesis) return;
  const v = speechSynthesis.getVoices().find(x => /^(id|in)([-_]|$)/i.test(x.lang)); if (!v) return;      // tanpa suara Indonesia, lebih baik diam
  const u = new SpeechSynthesisUtterance(t.replace(/BLNX/g, 'B L N X').replace(/-?Rp\s?([\d.]+)/g, '$1 rupiah').replace(/\b([A-Z])-0?(\d+)\b/g, '$1 $2').slice(0, 320)); u.voice = v; u.lang = v.lang; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u);
}
const GALAT_SUARA = {'not-allowed': 'Mikrofon belum diizinkan. Tekan ikon di kiri alamat web, lalu izinkan Mikrofon.', 'service-not-allowed': 'Perintah suara tidak diizinkan di browser ini. Coba pakai Chrome.', 'no-speech': 'Suaranya belum terdengar. Coba lagi, bicara lebih dekat.', 'audio-capture': 'Mikrofon tidak ditemukan di perangkat ini.', network: 'Perintah suara perlu internet. Coba lagi.', 'language-not-supported': 'Browser ini belum mengenali bahasa Indonesia. Coba pakai Chrome.'};
function rekam(f) {
  const b = $('.asm', f), i = f.elements.q; if (!KENAL) return toast('Browser ini belum mendukung perintah suara. Pakai Chrome terbaru.');
  if (dengar.r) return dengar.r.stop();
  if (as.sibuk) return; diamkan(); let teks = '', lama = i.value, galat = ''; const r = dengar.r = new KENAL(), tanda = n => { b.classList.toggle('on', n); b.setAttribute('aria-pressed', n); i.placeholder = n ? 'Silakan bicara…' : TULIS; };
  r.lang = 'id-ID'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
  r.onresult = e => { DIAM.akhir = Date.now(); teks = [...e.results].map(x => x[0].transcript).join(' ').trim(); i.value = teks; };
  r.onerror = e => { galat = e.error; if (e.error !== 'aborted') toast(GALAT_SUARA[e.error] || 'Suaranya tidak bisa dibaca. Coba lagi.'); };
  r.onend = () => { dengar.r = null; tanda(false); if (!f.isConnected || !saya) return; if (!teks || galat === 'aborted') { i.value = lama; return; } i.value = ''; dengar.tanya = true; tanya(rapiSuara(teks), true); };
  try { i.value = ''; r.start(); tanda(true); } catch (e) { dengar.r = null; tanda(false); toast('Mikrofon sedang dipakai. Coba lagi.'); }
}
const TULIS = 'Tulis atau ucapkan';
async function tanya(t, suara) {
  t = t.trim().slice(0, 500); if (!t || as.sibuk) return; if (!suara) diamkan(); if (await jawabanPendek(t)) return;
  as.sibuk = true; const siapa = saya, pt = usaha, x = {tunggu: 1}; as.isi.push({saya: t}, x); gAsisten();
  let h;
  try {
    h = await perintah(t, suara);
    if (!h && saya.ai) { try { const p = await api('tanyaAI', t, as.lalu, ringkasData());      // bila AI tidak bisa dipakai, logika di web menggantikan
      if (p && p.jenis === 'jawab' && p.pesan) h = {teks: p.pesan, menu: p.menu};
      else if (p) { h = await jalankan(p, 1); if (h.baris && h.baris.length) { const j = await api('jelaskanAI', t, hasilTeks(h)).catch(() => null); if (j) h.teks = j; } } } catch (e) { if (/Batas/.test(e.message)) toast(e.message); } }
    if (h) { if (h.baris && h.baris.length && h.judul) as.tabel = {judul: h.judul, baris: h.baris, nama: h.nama, menu: h.menu}; }
    else { const l = langkahTanya(t); h = l ? await berantai(l) : await satuLangkah(t); }
    as.lalu = [as.lalu || '', 'Pengguna: ' + t, 'ASK BLNX: ' + [h.teks, ...(h.poin || [])].join(' ').slice(0, 500)].join('\n').slice(-2400);
  } catch (e) { h = {teks: e.message || 'Data tidak bisa diambil.'}; }
  if (saya !== siapa || usaha !== pt) return;
  as.sibuk = false;
  as.isi[as.isi.indexOf(x)] = h; if (as.isi.length > 24) as.isi.splice(0, 2);
  gAsisten(); if (suara) bicara(h.bagian ? h.bagian.map(y => y.teks).join(' ') : h.teks); if (h.unduh && (h.baris || h.lembar)) unduhAs(h);
}
/* Pertanyaan lanjutan ("kalau bulan lalu?", "yang F-01 saja", "unduh") memakai pertanyaan sebelumnya. */
function sambung(q, p) {
  const a = as.p; if (!a || p.jenis !== 'data') return p;
  const lanjut = /^(kalau|terus|lalu|dan|yang|coba|sekarang|itu|gimana kalau|unduh|urutkan|excel)\b/.test(q), kosong = !p.data || p.tebak;
  if (!kosong || !lanjut && p.data) return p;
  if (!lanjut && !p.dari && p.kelompok === 'tidak' && p.urut === 'tidak' && !p.unduh) return p;
  return {...a, kata: p.kata.length ? p.kata : a.kata, dari: p.dari || a.dari, sampai: p.sampai || a.sampai, kelompok: p.kelompok !== 'tidak' ? p.kelompok : a.kelompok, urut: p.urut !== 'tidak' ? p.urut : a.urut, batas: p.batas || a.batas, unduh: p.unduh};
}
function tutupAsisten(hapus) { const p = $('#ass'); if (dengar.r) dengar.r.abort(); diamkan(); if (p) p.remove(); $('#tny').style.display = ''; if (hapus) { foto = null; as.isi = []; as.lalu = as.p = as.q = as.tahan = as.tabel = as.rw = null; as.berkas = []; as.sibuk = false; } }
function bukaAsisten() {
  if ($('#ass')) return;
  const p = document.createElement('section'); p.id = 'ass'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'BLNX');
  p.innerHTML = '<div class="asj"><i class="asv">' + ROBOT + '</i><b>BLNX<small>Siap bantu cek barang dan data</small></b>' + (KENAL && window.speechSynthesis ? '<button type="button" id="asu" title="Suara jawaban" aria-label="Suara jawaban"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="bny" d="M15.5 9a4.5 4.5 0 010 6M18.2 6.5a8 8 0 010 11"/><path class="sny" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button>' : '') + '<button type="button" id="ast" aria-label="Tutup">✕</button></div><div class="asi" aria-live="polite"></div><div class="asb"></div><form class="asf" autocomplete="off">' + (adaTujuan().length ? '<label class="btn alt kecil tbh akm" title="Kirim foto"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg><input type="file" accept="image/*,application/pdf" multiple aria-label="Kirim foto"></label>' : '') + '<input name="q" maxlength="500" placeholder="' + TULIS + '" aria-label="Pertanyaan"><button type="button" class="asm" title="Bicara" aria-label="Bicara" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3"/></svg></button><button class="btn kecil">Kirim</button></form>';
  document.body.append(p); $('#tny').style.display = 'none'; gAsisten();
  $('#ast').onclick = () => tutupAsisten();
  const su = $('#asu'); if (su) { const g = () => { su.classList.toggle('mati', !bersuara()); su.setAttribute('aria-pressed', bersuara()); }; g(); su.onclick = () => { try { localStorage.setItem('blnx_suara', bersuara() ? '0' : '1'); } catch (e) {} g(); if (!bersuara() && window.speechSynthesis) speechSynthesis.cancel(); toast(bersuara() ? 'Jawaban dibacakan saat Anda bertanya lewat suara' : 'Suara jawaban dimatikan'); }; }
  $('.asm', p).onclick = () => rekam($('.asf', p));
  /* Foto ditahan dulu supaya perintahnya bisa ditulis sebelum dikirim. */
  const gBerkas = () => { const w = $('.asb', p), n = as.berkas.length; w.innerHTML = n ? `<b>${num(n)} foto siap dikirim</b>${['keluar', 'pemakaian'].filter(k => TUJUAN[k][1]()).map(k => `<button type="button" data-kt="${k}">${TUJUAN[k][0]}</button>`).join('')}<button type="button" data-bh aria-label="Batalkan foto">✕</button>` : ''; };
  const ambil = ke => { const l = as.berkas, v = f.elements.q.value; as.berkas = []; f.elements.q.value = ''; gBerkas(); if (ke) as.isi.push({saya: `${num(l.length)} foto ke ${TUJUAN[ke][0]}`}); kirimFoto(l, v, ke); };
  if ($('.akm input', p)) $('.akm input', p).onchange = e => { as.berkas.push(...e.target.files); e.target.value = ''; gBerkas(); f.elements.q.focus(); };
  const f = $('.asf', p); f.onsubmit = e => { e.preventDefault(); const v = f.elements.q.value; if (as.sibuk) return; if (as.berkas.length) return ambil(); f.elements.q.value = ''; tanya(v); }; gBerkas(); p.oninput = ketikQty; p.onkeydown = e => { if (e.key === 'Enter' && 'qj' in e.target.dataset) { e.preventDefault(); $('[data-qs]', e.target.closest('.qas')).click(); } };
  p.onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.kt) { if (!as.sibuk) ambil(b.dataset.kt); }
    else if ('bh' in b.dataset) { as.berkas = []; gBerkas(); }
    else if (b.dataset.tj) { const t = as.tahan; as.tahan = null; if (!t || as.sibuk) return; as.isi.push({saya: TUJUAN[b.dataset.tj][0]}); kirimFoto(t.l, t.teks, b.dataset.tj); }
    else if (b.dataset.bk) { const x = as.isi[+b.dataset.bk], id = x.batal; if (!id) return; b.disabled = true; batalKl(id).then(() => { x.batal = null; as.isi.push({teks: 'Sudah saya batalkan. Barang keluar tadi dihapus dari daftar.'}); gAsisten(); if (page === 'keluar') gDaftarKeluar(); }, e => { b.disabled = false; toast(e.message); }); }
    else if (b.dataset.qs) simpanQty(+b.dataset.qs, b);
    else if (b.dataset.qx) { const x = as.isi[+b.dataset.qx]; if (as.sibuk) return; delete x.qty; x.teks = 'Baik, tidak jadi dicatat.'; gAsisten(); }
    else if ('cth' in b.dataset) tanya(b.dataset.t || b.textContent, b.dataset.t ? 'periksa' : false); else if (b.dataset.ux) unduhAs(as.isi[+b.dataset.ux]); else if (b.dataset.mn) { if (innerWidth < 860) tutupAsisten(); buka(b.dataset.mn); } };
  if (innerWidth >= 860) f.elements.q.focus();
}
/* Robot menawarkan bantuan sesekali, dan berhenti sendiri bila layar sedang dipakai mengetik. */
const TAWARAN = ['Ada yang bisa saya bantu?', 'Mau cek sisa barang?', 'Bicara saja, saya dengarkan', 'Barang apa yang harus dibeli?'];
$('#tny').onclick = bukaAsisten;
(() => { let i = 0; const g = $('#tny .rb-s'), tawar = () => { if (!saya || document.hidden || $('#ass') || document.documentElement.classList.contains('ngetik')) return; g.textContent = TAWARAN[i++ % TAWARAN.length]; g.classList.add('on'); $('#tny').classList.add('gerak'); setTimeout(() => { g.classList.remove('on'); $('#tny').classList.remove('gerak'); }, 5000); }; setTimeout(tawar, 4000); setInterval(tawar, 28000); })();
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#ass')) tutupAsisten(); });


/* ---- AKUN ---- */
let AK = null;
const ak = {edit: null, img: {}, pin: null};
/* kapasitas: [kunci, nama, menu yang harus terbuka] */
const PERAN = [['ajukan', 'Mengajukan Purchase Order', 'pembelian'], ['approval', 'Menyetujui atau menolak Purchase Order', 'approval'], ['km', 'Mengisi KM/HM HARIAN dan rencana kerja', 'harian'], ['stok', 'Menyesuaikan stok lewat upload Excel STOCK OPNAME', 'opname']];
const MENU_PILIH = MENU.filter(x => x[0] !== 'akun').map(x => { const h = Object.keys(USAHA).filter(k => USAHA[k].menu.includes(x[0])); return [x[0], x[1] + (h.length === 1 ? ' (' + USAHA[h[0]].kode + ')' : '')]; });
const waktuWib = t => { const d = new Date(t + 7 * 36e5).toISOString(); return tgl(d) + ' ' + d.slice(11, 16); }, jamKunci = t => waktuWib(t).slice(11) + (waktuWib(t).slice(0, 10) === tgl(HARI) ? '' : ', ' + waktuWib(t).slice(0, 10));
const utama = a => a.peran.includes('admin');
/* Perkecil gambar di browser supaya muat disimpan. */
function kecilkan(file) {
  return new Promise((ok, no) => { const im = new Image(), u = URL.createObjectURL(file);
    im.onerror = () => { URL.revokeObjectURL(u); no(new Error('File bukan gambar')); };
    im.onload = () => { URL.revokeObjectURL(u); let w = 460;
      for (;;) { const s = Math.min(1, w / im.width, w * .7 / im.height), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * s)); c.height = Math.max(1, Math.round(im.height * s)); const k = c.getContext('2d'); k.fillStyle = '#fff'; k.fillRect(0, 0, c.width, c.height); k.drawImage(im, 0, 0, c.width, c.height);
        const d = c.toDataURL('image/jpeg', .88);
        if (d.length <= 39000) return ok(d); w *= .8; if (w < 60) return no(new Error('Gambar terlalu rumit')); } };
    im.src = u; });
}
async function halamanAkun() {
  kerangka('akun');
  if (AK) gAkun();
  const lama = JSON.stringify(AK);
  try { const x = await api('daftarAkun'); if ((ak.edit || ak.nt && AK && JSON.stringify(ak.nt) !== JSON.stringify(AK.notif)) && AK) return; if (JSON.stringify(x) === lama) return; AK = x; ak.nt = null; } catch (e) { if (page === 'akun' && !AK) $('.card').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  if (page === 'akun') gAkun();
}
/* Penerima WA: ak.nt menyimpan perubahan yang belum disimpan. */
function gNotif() {
  const el = $('#ntf'), N = ak.nt = ak.nt || JSON.parse(JSON.stringify(AK.notif)), J = {minta: 'PO MENUNGGU APPROVAL', hasil: 'PO SUDAH DIAPPROVE / DITOLAK'};
  const cek = (g, i, x) => Object.keys(J).map(k => `<td class="tgh"><input type="checkbox" data-c="${g},${i},${k}" aria-label="${esc((x.nama || 'Nomor baru') + ': ' + J[k])}" ${x[k] ? 'checked' : ''} ${g === 'akun' && !x.wa ? 'disabled' : ''}></td>`).join('');
  el.innerHTML = `<div class="baris"><b>Penerima notifikasi WA</b><button type="button" class="btn alt kecil" id="ntb">Tambah nomor lain</button></div>
  <div class="tw"><table class="ntf"><thead><tr><th>NAMA</th><th>NO. WA</th><th class="tgh">${J.minta}</th><th class="tgh">${J.hasil}</th><th></th></tr></thead><tbody>${N.akun.map((x, i) => `<tr><td><b>${esc(x.nama)}</b></td><td>${x.wa ? esc(x.wa) : '<span class="tag">Belum diisi</span>'}</td>${cek('akun', i, x)}<td></td></tr>`).join('')}
  ${N.luar.map((x, i) => `<tr><td><input data-t="${i},nama" aria-label="Nama penerima" placeholder="Nama" value="${esc(x.nama)}"></td><td><input data-t="${i},wa" aria-label="No. WA penerima" placeholder="08…" inputmode="tel" value="${esc(x.wa)}"></td>${cek('luar', i, x)}<td><button type="button" class="btn alt kecil" data-hn="${i}">Hapus</button></td></tr>`).join('')}
  <tr><td colspan="2"><b>Pengaju PO</b></td><td></td><td class="tgh"><input type="checkbox" id="npj" aria-label="Pengaju PO: ${J.hasil}" ${N.pengaju ? 'checked' : ''}></td><td></td></tr></tbody></table></div><p class="err" role="alert"></p><button type="button" class="btn" id="nsm">Simpan penerima</button>`;
  el.oninput = e => { const t = e.target, c = t.dataset; t.classList.remove('bad'); $('.err', el).textContent = '';
    if (c.c) { const [g, i, k] = c.c.split(','); N[g][i][k] = t.checked; } else if (c.t) { const [i, k] = c.t.split(','); N.luar[i][k] = t.value; } else if (t.id === 'npj') N.pengaju = t.checked; };
  $('#ntb').onclick = () => { N.luar.push({nama: '', wa: '', minta: false, hasil: false}); gNotif(); $(`[data-t="${N.luar.length - 1},nama"]`).focus(); };
  el.querySelectorAll('[data-hn]').forEach(b => b.onclick = () => { N.luar.splice(+b.dataset.hn, 1); gNotif(); });
  $('#nsm').onclick = async e => {
    const salah = [...el.querySelectorAll('[data-t]')].filter(i => { const k = !i.value.trim(); i.classList.toggle('bad', k); return k; });
    if (salah.length) { $('.err', el).textContent = 'Lengkapi nama dan nomor WA'; salah[0].focus(); return; }
    e.target.disabled = true; e.target.textContent = 'Menyimpan…';
    try { AK = await api('simpanSetelan', {notif: N}); ak.nt = null; if (page === 'akun') gNotif(); toast('Penerima notifikasi disimpan'); }
    catch (x) { $('.err', el).textContent = x.message; e.target.disabled = false; e.target.textContent = 'Simpan penerima'; } };
}
/* ---- Kecepatan web (hanya admin) ---- */
const LAJU = [['g', 'Lancar'], ['', 'Mulai melambat'], ['r', 'Berat']];
const LANJUT = 'Kirim gambar bagian ini ke Claude untuk diperiksa.';
const SARAN = {
  simpan: ['Di Apps Script jalankan percepatSpreadsheet sampai tertulis SELESAI, lalu pasangPemicu.', LANJUT],
  hitung: ['Di Apps Script jalankan percepatSpreadsheet sampai tertulis SELESAI, lalu pasangPemicu.', LANJUT],
  jatah: ['Jatah harian Google hampir habis, jadi data diperbarui lebih jarang sampai besok.', LANJUT],
  isi: ['Pindahkan sheet buatan web lewat Spreadsheet penyimpanan di bawah.', LANJUT]
};
const saranLaju = L => { const s = [...new Set(L.sebab.flatMap(k => SARAN[k] || []))].filter(x => x !== LANJUT && !(L.ringan && /percepatSpreadsheet/.test(x))); return L.sebab.length ? [...s, LANJUT] : s; };
const angkaLaju = L => [['Rata-rata menyimpan', L.simpan, 'detik'], ['Memperbarui data', L.hitung, 'detik'], ['Jatah Google hari ini', L.jatah, 'dari 90 menit'], ['Spreadsheet terisi', L.isi, '%']];
function htmlLaju(L) {
  if (!L) return '';
  const w = LAJU[L.s], s = saranLaju(L);
  return `<section class="card utuh" id="laj"><div class="baris"><b>Kecepatan web</b>${L.akhir ? `<span class="lc ${w[0]}">${w[1]}</span>` : '<span class="lc z">Sedang mengumpulkan data</span>'}</div><div class="kpis diamkpi">${angkaLaju(L).map(([n, v, u], i) => `<div class="kpi"><span>${L.sebab.includes(['simpan', 'hitung', 'jatah', 'isi'][i]) ? '<i class="dot"></i>' : ''}${n}</span><strong>${v === null || v === undefined ? '-' : num(v)}</strong> <small>${u}</small></div>`).join('')}</div>${s.length ? `<h4>Rekomendasi</h4><ol class="srn">${s.map(x => `<li>${x}</li>`).join('')}</ol>` : ''}</section>`;
}
/* Peringatan untuk admin; bila ditutup, muncul lagi besok. */
function gLaju() {
  const m = $('#main'), a = $('#lju'); let tutup = ''; try { tutup = localStorage.getItem('laju_tutup'); } catch (e) {}
  if (!saya || !boleh('admin') || !saya.laju || page === 'akun' || tutup === HARI + saya.laju) { if (a) a.remove(); return; }
  if (a) return;
  const d = document.createElement('div'); d.id = 'lju'; d.setAttribute('role', 'status'); d.innerHTML = `<b>${saya.laju > 1 ? 'Web sudah berat' : 'Web mulai melambat'}</b><button type="button" class="btn kecil">Lihat rekomendasi</button><button type="button" class="btn alt kecil" aria-label="Tutup">✕</button>`;
  const [l, x] = d.querySelectorAll('button'); l.onclick = () => { AK = null; buka('akun'); setTimeout(() => { const e = $('#laj'); if (e) e.scrollIntoView({block: 'center'}); }, 1200); }; x.onclick = () => { try { localStorage.setItem('laju_tutup', HARI + saya.laju); } catch (e) {} d.remove(); };
  document.body.append(d);
}
async function tanyaLaju(q) {
  if (!boleh('admin') || !/\b(web|sistem|spreadsheet|aplikasi|website)\b/.test(q) || !/\b(lambat|melambat|lemot|berat|kecepatan|cepat|lancar|ngelag|penuh|kapasitas)\b/.test(q)) return null;
  const L = (await api('daftarAkun')).laju; if (!L) return null;
  if (!L.akhir) return {teks: 'Data kecepatan masih dikumpulkan. Coba tanya lagi sekitar 15 menit lagi.'};
  return {teks: ['Web masih lancar, belum ada yang perlu dilakukan.', 'Web mulai melambat.', 'Web sudah berat.'][L.s], poin: [...saranLaju(L), ...angkaLaju(L).filter(x => x[1] !== null).map(x => `${x[0]}: ${num(x[1])} ${x[2]}`)], menu: 'akun'};
}
function gAkun() {
  const E = ak.edit, diri = !!(E && E.diri), gb = j => { const v = j in ak.img ? ak.img[j] : E && E[j] || ''; return `<div class="gb">${v ? `<img alt="" src="${esc(v)}"><button type="button" class="btn alt kecil" data-hg="${j}">Hapus</button>` : ''}<input type="file" accept="image/*" data-gb="${j}"></div>`; };
  const m = $('#main'); m.querySelectorAll('section').forEach(x => x.remove());
  m.insertAdjacentHTML('beforeend', `<section class="card utuh"><div class="baris"><b>Akun: ${AK.akun.length}</b><div><button class="btn alt kecil" id="apn">${ak.pin ? 'Sembunyikan password' : 'Tampilkan password'}</button> <button class="btn alt kecil" id="uxl">Unduh Excel</button> <button class="btn kecil" id="abr">Tambah akun</button></div></div><div class="tw"><table><thead><tr><th>USERNAME</th><th>JABATAN</th><th>NO. WA</th><th>GUDANG / ALAT SCAN</th><th>PASSWORD</th><th>PERUSAHAAN</th><th>MENU</th><th>KAPASITAS</th><th>TANDA TANGAN</th><th>CAP</th><th></th></tr></thead><tbody>${AK.akun.map(a => `<tr><td><b>${esc(a.nama)}</b>${a.kunci ? `<br><span class="lc r">Terkunci sampai ${jamKunci(a.kunci)}</span>` : ''}</td><td>${esc(a.jabatan || '-')}</td><td>${esc(a.wa || '-')}</td><td>${esc(a.gudang || '-')}${a.scan ? `<br><span class="lc g">${esc(a.scan)}</span>` : ''}</td><td class="pin">${!ak.pin ? '••••••' : ak.pin[a.id] ? `<b>${esc(ak.pin[a.id])}</b>` : '<small>Muncul setelah akun ini masuk lagi atau password diganti</small>'}</td><td>${a.pt.map(k => USAHA[k].kode).join(', ')}</td><td>${utama(a) ? '<span class="lc g">ADMIN</span> Semua menu' : MENU_PILIH.filter(x => a.menu.includes(x[0])).map(x => x[1]).join(', ')}</td><td>${PERAN.filter(x => a.peran.includes(x[0])).map(x => x[1]).join(', ') || 'Hanya melihat'}</td>${['ttd', 'cap'].map(j => `<td>${a[j] ? `<img class="mini" alt="Ada" src="${esc(a[j])}">` : '-'}</td>`).join('')}<td><button class="btn alt kecil" data-ed="${a.id}">Ubah</button>${a.kunci ? ` <button class="btn kecil" data-bk="${a.id}">Buka kunci</button>` : ''}</td></tr>`).join('')}</tbody></table></div></section>
  ${E ? `<section class="card utuh" id="fak"><form novalidate autocomplete="off"><div class="grid"><label class="f">Username<input name="nama" value="${esc(E.nama || '')}"></label><label class="f">Jabatan<input name="jabatan" value="${esc(E.jabatan || '')}"></label><label class="f">No. WA<input name="wa" inputmode="tel" value="${esc(E.wa || '')}"></label><label class="f">${E.id ? 'Password baru (kosongkan bila tidak diganti)' : 'Password (minimal 8, huruf dan angka)'}<input name="pin" type="password" autocomplete="new-password"></label></div>
  <div class="grid"><label class="f">Gudang<input name="gudang" list="lgd" maxlength="40" value="${esc(E.gudang || '')}"><datalist id="lgd">${[...new Set(AK.akun.map(a => a.gudang).filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('')}</datalist></label><label class="f">Alat scan<input name="scan" maxlength="40" placeholder="Contoh: Scanner 1" value="${esc(E.scan || '')}"></label><label class="f">Hasil scan masuk ke<select name="tuju">${Object.keys(TUJU).map(k => `<option value="${k}" ${(E.tuju || 'keluar') === k ? 'selected' : ''}>${TUJU[k]}</option>`).join('')}</select></label></div>
  <div class="grid hak"><fieldset><legend>Perusahaan</legend><div class="izin">${Object.keys(USAHA).map(k => `<label><input type="checkbox" name="pt" value="${k}" ${diri || (E.pt || []).includes(k) ? 'checked' : ''} ${diri ? 'disabled' : ''}> ${USAHA[k].nama}</label>`).join('')}</div></fieldset><fieldset><legend>Menu yang muncul</legend><div class="izin">${MENU_PILIH.map(([k, n]) => `<label><input type="checkbox" name="menu" value="${k}" ${diri || (E.menu || []).includes(k) ? 'checked' : ''} ${diri ? 'disabled' : ''}> ${n}</label>`).join('')}</div></fieldset>
  <fieldset><legend>Kapasitas</legend><div class="izin">${PERAN.map(([k, n]) => `<label><input type="checkbox" name="peran" value="${k}" ${(E.peran || []).includes(k) ? 'checked' : ''}> ${n}</label>`).join('')}</div></fieldset></div>
  <div class="grid"><div class="f"><b>Tanda tangan digital</b>${gb('ttd')}</div><div class="f"><b>Cap</b>${gb('cap')}</div></div><p class="err" role="alert"></p><button class="btn">Simpan akun</button> <button type="button" class="btn alt" id="abt">Batal</button>${E.id && !diri ? ' <button type="button" class="btn alt" id="ahp">Hapus akun</button>' : ''}</form></section>` : ''}
  ${htmlLaju(AK.laju)}<section class="card utuh"><div class="grid"><form id="fwa" autocomplete="off"><label class="f">Token Fonnte untuk WA otomatis ${AK.wa ? '<span class="tag g">✓ Aktif</span>' : '<span class="tag">Belum diisi</span>'}<input name="t" type="password" autocomplete="off"></label><p style="margin:10px 0 0"><button class="btn kecil">Simpan token</button>${AK.wa ? ' <button type="button" class="btn alt kecil" id="wah">Matikan</button>' : ''}</p></form>
  <div class="f"><b>Logo di Purchase Order</b><div class="gb"><img alt="" src="${esc(AK.logo)}"><input type="file" accept="image/*" id="lgo"></div></div></div><p class="err" id="ers" role="alert"></p></section><section class="card utuh" id="ntf"></section>
  <section class="card utuh" id="sis"><div class="grid hak"><form data-ss="alamat"><label class="f">Alamat web<input name="v" inputmode="url" placeholder="https://" value="${esc(AK.alamat || (DI_GITHUB ? location.origin + location.pathname : ''))}"></label><p style="margin:10px 0 0"><button class="btn kecil">Simpan alamat</button></p></form>
  <form data-ss="kunciAI" autocomplete="off"><label class="f">Kunci API Claude untuk ASK BLNX ${AK.ai ? '<span class="tag g">✓ Aktif</span>' : '<span class="tag">Belum diisi</span>'}<input name="v" type="password" autocomplete="off"></label><p style="margin:10px 0 0"><button class="btn kecil">Simpan kunci</button>${AK.ai ? ' <button type="button" class="btn alt kecil" id="aih">Matikan</button>' : ''}</p></form>
  <form data-ss="gudang"><label class="f">Spreadsheet penyimpanan ${AK.gudang ? `<a class="tdrive" target="_blank" rel="noopener" href="${esc(AK.gudang)}">Buka</a>` : '<span class="tag">Masih di spreadsheet utama</span>'}<input name="v" inputmode="url" placeholder="Tempel link spreadsheet kosong"></label><p style="margin:10px 0 0"><button class="btn kecil">Pindahkan ke link ini</button> <button type="button" class="btn alt kecil" id="gdb">Buat spreadsheet baru</button></p></form></div><p class="err" id="ess" role="alert"></p></section>
  <section class="card utuh"><div class="baris"><b>Catatan akses</b></div>${AK.catatan.length ? `<div class="tw" style="max-height:320px"><table><thead><tr><th>WAKTU</th><th>KEJADIAN</th><th>USERNAME</th><th>KETERANGAN</th></tr></thead><tbody>${AK.catatan.map(c => `<tr><td>${waktuWib(c[0])}</td><td>${c[1] === 'TERKUNCI' ? '<span class="lc r">TERKUNCI</span>' : esc(c[1])}</td><td>${esc(c[2])}</td><td>${esc(c[3] || '-')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">Belum ada catatan</p>'}</section>`);
  $('#uxl').onclick = () => excel('Akun', [{nama: 'Akun', judul: ['USERNAME', 'JABATAN', 'NO. WA', 'GUDANG', 'ALAT SCAN', 'PERUSAHAAN', 'MENU', 'KAPASITAS'], baris: AK.akun.map(a => [a.nama, a.jabatan || '', a.wa || '', a.gudang || '', a.scan || '', a.pt.map(k => USAHA[k].kode).join(', '), utama(a) ? 'Semua menu (ADMIN)' : MENU_PILIH.filter(x => a.menu.includes(x[0])).map(x => x[1]).join(', '), PERAN.filter(x => a.peran.includes(x[0])).map(x => x[1]).join(', ') || 'Hanya melihat'])}, {nama: 'Catatan akses', judul: ['WAKTU', 'KEJADIAN', 'USERNAME', 'KETERANGAN'], baris: AK.catatan.map(c => [waktuWib(c[0]), c[1], c[2], c[3] || ''])}]);
  m.querySelectorAll('[data-bk]').forEach(b => b.onclick = async () => { b.disabled = true; try { AK = await api('bukaKunci', b.dataset.bk); gAkun(); toast('Kunci dibuka'); } catch (e) { toast(e.message); b.disabled = false; } });
  const sistem = async (b, fn, isi, t) => { const l = b.textContent; b.disabled = true; b.textContent = 'Menyimpan…'; try { AK = await api(fn, isi); gAkun(); toast(t); } catch (e) { $('#ess').textContent = e.message; b.disabled = false; b.textContent = l; } };
  m.querySelectorAll('[data-ss]').forEach(f => f.onsubmit = e => { e.preventDefault(); const k = f.dataset.ss, v = f.elements.v.value.trim(), b = $('.btn', f); if (!v && k !== 'alamat') return;
    if (k === 'gudang') sistem(b, 'pindahGudang', v, 'Data web dipindahkan'); else sistem(b, 'simpanSetelan', {[k]: v}, k === 'alamat' ? 'Alamat web disimpan' : 'ASK BLNX memakai Claude'); });
  if ($('#aih')) $('#aih').onclick = e => sistem(e.target, 'simpanSetelan', {kunciAI: ''}, 'Claude dimatikan');
  $('#gdb').onclick = e => { if (!e.target.dataset.y) { e.target.dataset.y = 1; e.target.textContent = 'Klik lagi untuk memindahkan'; return; } sistem(e.target, 'pindahGudang', 'baru', 'Data web dipindahkan ke spreadsheet baru'); };
  gNotif();
  const setel = async (s, t) => { try { AK = await api('simpanSetelan', s); if (s.logo) { LOGO.wln = AK.logo; gambarNav(); } if (s.logo && po.awal) pasang('po', {...po.awal, logo: AK.logo}); gAkun(); toast(t); } catch (e) { $('#ers').textContent = e.message; } };
  $('#apn').onclick = async e => { if (ak.pin) { ak.pin = null; return gAkun(); } e.target.disabled = true; try { ak.pin = await api('lihatPin'); if (page === 'akun') gAkun(); } catch (x) { toast(x.message); e.target.disabled = false; } };
  $('#abr').onclick = () => { ak.edit = {peran: [], menu: [], pt: []}; ak.img = {}; gAkun(); $('#fak').scrollIntoView(); };
  m.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { ak.edit = AK.akun.find(x => x.id === b.dataset.ed); ak.img = {}; gAkun(); $('#fak').scrollIntoView(); });
  $('#fwa').onsubmit = e => { e.preventDefault(); const t = e.target.elements.t.value.trim(); if (t) setel({token: t}, 'WA otomatis aktif'); };
  if ($('#wah')) $('#wah').onclick = () => setel({token: ''}, 'WA otomatis dimatikan');
  $('#lgo').onchange = async e => { try { setel({logo: await kecilkan(e.target.files[0])}, 'Logo disimpan'); } catch (x) { $('#ers').textContent = x.message; } };
  if (!E) return;
  const fm = $('#fak form'), simpanIsian = () => { ak.edit = {...E, nama: fm.elements.nama.value, jabatan: fm.elements.jabatan.value, wa: fm.elements.wa.value, gudang: fm.elements.gudang.value, scan: fm.elements.scan.value, tuju: fm.elements.tuju.value, pt: [...fm.querySelectorAll('[name=pt]:checked')].map(x => x.value), menu: [...fm.querySelectorAll('[name=menu]:checked')].map(x => x.value), peran: [...fm.querySelectorAll('[name=peran]:checked')].map(x => x.value)}; };
  const pin = v => { gAkun(); $('#fak [name=pin]').value = v; };
  fm.querySelectorAll('[data-gb]').forEach(i => i.onchange = async () => { const p = fm.elements.pin.value; try { const g = await kecilkan(i.files[0]); simpanIsian(); ak.img[i.dataset.gb] = g; pin(p); } catch (x) { $('.err', fm).textContent = x.message; } });
  fm.querySelectorAll('[data-hg]').forEach(b => b.onclick = () => { const p = fm.elements.pin.value; simpanIsian(); ak.img[b.dataset.hg] = ''; pin(p); });
  /* Kapasitas membuka menunya; menu yang ditutup melepas kapasitasnya. */
  fm.addEventListener('change', e => { const t = e.target; if (t.name === 'peran' && t.checked) fm.querySelector(`[name=menu][value=${PERAN.find(x => x[0] === t.value)[2]}]`).checked = true;
    if (t.name === 'menu' && !t.checked) PERAN.filter(x => x[2] === t.value).forEach(x => fm.querySelector(`[name=peran][value=${x[0]}]`).checked = false); });
  $('#abt').onclick = () => { ak.edit = null; gAkun(); };
  if ($('#ahp')) $('#ahp').onclick = async e => { if (e.target.dataset.y) { try { AK = await api('hapusAkun', E.id); ak.nt = null; ak.edit = null; gAkun(); toast('Akun dihapus'); } catch (x) { $('.err', fm).textContent = x.message; } } else { e.target.dataset.y = 1; e.target.textContent = 'Klik lagi untuk menghapus'; } };
  fm.onsubmit = async e => { e.preventDefault(); simpanIsian(); if (!ak.edit.pt.length) { $('.err', fm).textContent = 'Pilih minimal satu perusahaan'; return; } if (!ak.edit.menu.length) { $('.err', fm).textContent = 'Pilih minimal satu menu'; return; } const d = {id: E.id, nama: ak.edit.nama, jabatan: ak.edit.jabatan, wa: ak.edit.wa, gudang: ak.edit.gudang, scan: ak.edit.scan, tuju: ak.edit.tuju, pt: ak.edit.pt, menu: ak.edit.menu, peran: ak.edit.peran, pin: fm.elements.pin.value, ...ak.img}, b = $('.btn', fm);
    b.disabled = true; try { AK = await api('simpanAkun', d); if (ak.pin) ak.pin = await api('lihatPin'); ak.nt = null; ak.edit = null; const s = AK.akun.find(x => x.diri); if (s) { saya.nama = s.nama; saya.gudang = s.gudang; saya.scan = s.scan; saya.tuju = s.tuju; simpanMasuk(); catatAkunScan(); gambarNav(); hakBaru(s); } if (page === 'akun') gAkun(); toast('Akun ' + d.nama + ' disimpan'); } catch (x) { $('.err', fm).textContent = x.message; b.disabled = false; } };
}

/* ---- Masuk ---- */
const bacaKenal = () => { try { return JSON.parse(localStorage.getItem('kenal')) || {}; } catch (e) { return {}; } };
function tampilMasuk(pesan, pasang) {
  tutupAsisten(true);
  pasang = pasang === undefined ? !ADA_ADMIN : pasang;
  document.body.className = 'keluar';
  $('#main').innerHTML = `<div class="gerbang"><div class="kiri"><h1>Kerja cerdas,<br>kerja aman,<br>kerja cepat.</h1><svg viewBox="-20 0 520 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${muatTanah()}</svg></div>
  <form class="login" novalidate>${pasang ? '<h2>Buat akun admin</h2>' : ''}${pasang ? '<label class="f">Kode pemasangan<input name="kode" autocomplete="off"></label>' : ''}<label class="f">Username<input name="nama" autocomplete="username"></label>${pasang ? '<label class="f">No. WA<input name="wa" inputmode="tel"></label>' : ''}<label class="f">${pasang ? 'Password baru (minimal 8, huruf dan angka)' : 'Password'}<input name="pin" type="password" autocomplete="${pasang ? 'new' : 'current'}-password"></label><p class="err" role="alert">${esc(pesan || '')}</p><button class="btn">${pasang ? 'Buat akun' : 'Masuk'}</button><button type="button" class="tautan" id="gnt">${pasang ? 'Sudah punya akun? Masuk' : 'Lupa password admin?'}</button><small class="dua-pt">${Object.values(USAHA).map(u => u.nama).join(' · ')}</small></form></div>`;
  const fm = $('.login');
  gTahan();
  $('#gnt').onclick = () => tampilMasuk('', !pasang);
  fm.onsubmit = async e => { e.preventDefault(); const v = n => fm.elements[n].value.trim(), b = $('.btn', fm);
    const kurang = [...fm.querySelectorAll('input')].filter(i => { i.classList.toggle('bad', !i.value.trim()); return !i.value.trim(); }); if (kurang.length) { kurang[0].focus(); return; }
    b.disabled = true; b.textContent = 'Memeriksa…';
    try { saya = await (pasang ? panggilServer('pasangAdmin', v('kode'), {nama: v('nama'), wa: v('wa'), pin: v('pin')}) : panggilServer('masuk', v('nama'), v('pin'), bacaKenal()[T(v('nama'))] || '', ptLalu())); ADA_ADMIN = true; if (saya.kenal) { try { localStorage.setItem('kenal', JSON.stringify({...bacaKenal(), [T(saya.nama)]: saya.kenal})); } catch (e) {} delete saya.kenal; } catatAktif(true); AWAL = saya.awal || null; delete saya.awal; simpanMasuk(); mulai(); }
    catch (x) { $('.err', fm).textContent = x.message; b.disabled = false; b.textContent = pasang ? 'Buat akun' : 'Masuk'; } };
}
function keluar(pesan) {
  kosongkanBarang(); saya = null; D = A = KM = AK = B = null; ak.edit = ak.nt = ak.pin = null; po.daftar = null; po.awal = null; po.isi = {}; po.lamp = {}; po.jalan = {}; po.rinci = null; clearTimeout(siapkan.t); tutupPT(); clearTimeout(DN.t); DN.usang.clear(); DN.tunda.clear(); DN.akun = ''; po.lihat = ap.lihat = null; po.f = poBaru(); segar = false;
  Object.keys(FORM).forEach(k => delete FORM[k]);
  try { Object.keys(localStorage).filter(k => /^scm(_user|_v6|[789]_|10_)/.test(k)).forEach(k => localStorage.removeItem(k)); KUNCI.forEach(k => delete V[k]); } catch (e) {}
  gambarNav(); tampilMasuk(pesan); gAN(); gLaju();
}
function mulai() {
  if (!saya.pt || !saya.menu) {      // tanda masuk dari versi lama; hak sebenarnya menyusul dari server
    const p = saya.peran, lama = p.includes('input');
    saya.menu = saya.menu || MENU.map(x => x[0]).filter(m => p.includes('admin') || (m === 'approval' ? p.includes('approval') : m === 'pemakaian' ? lama : true));
    if ((lama || p.includes('ajukan')) && !saya.menu.includes('beli')) saya.menu.push('beli');
    saya.peran = [...p.filter(x => x !== 'input'), ...(lama ? ['ajukan', 'km'] : [])]; saya.pt = saya.pt || Object.keys(USAHA); simpanMasuk();
  }
  let k = ''; try { k = localStorage.getItem('scm_pt'); Object.keys(localStorage).filter(x => /^scm[789]_/.test(x)).forEach(x => localStorage.removeItem(x)); } catch (e) {}
  usaha = saya.pt.includes(k) ? k : saya.pt[0];
  bukaData(); buka(menuAwal()); catatAkunScan(); jalanAN(); setTimeout(lepasScan, 300);
}
/* Ambil data menu yang belum ada, supaya langsung terbuka saat diklik. */
const siapkan = async () => {
  if (!saya) return;
  if (!terima.sudah) return siapkan.t = setTimeout(siapkan, 1500);      // kiriman pertama didahulukan
  const ambil = (ada, fn, k, ...a) => ada ? null : api(fn, ...a).then(x => { if (saya) k === 'daftar' ? pakaiDaftar(x) : pasang(k, x); }, () => {});
  const adaPO = tampilMenu('pembelian') || tampilMenu('approval');
  await Promise.all([ambil(po.daftar || !adaPO, 'daftarPO', 'daftar'), ambil(po.awal || !adaPO, 'awalPO', 'po')]);
  if (!saya) return;
  await Promise.all([ambil(FORM.pemakaian || !tampilMenu('pemakaian'), 'getForm', 'pemakaian', 'pemakaian'), ambil(FORM.beli || !tampilMenu('beli'), 'getForm', 'beli', 'pembelian'), ambil(KM || !tampilMenu('harian') && !tampilMenu('dash'), 'getHarian', 'harian', false), ambil(A || !tampilMenu('stok') && !tampilMenu('harga'), 'getAcuan', 'acuan', false)]);
  if (saya && boleh('admin') && !AK) await api('daftarAkun').then(x => { if (saya) AK = AK || x; }, () => {});
};
/* Perangkat yang tersendat otomatis memakai tampilan tanpa animasi. */
function cekLaju(ulang) {
  if (tenang || document.hidden) return;
  let n = 0; const m = performance.now();
  const j = t => { n++; if (t - m < 1500) return requestAnimationFrame(j); if (n / (t - m) * 1000 < 45) { if (ulang) document.documentElement.classList.add('ringan'); else setTimeout(() => cekLaju(true), 1500); } };
  requestAnimationFrame(j);
}
setTimeout(cekLaju, 4000); setTimeout(cekLaju, 45000);
document.addEventListener('focusin', e => document.documentElement.classList.toggle('ngetik', e.target.matches('input,textarea,select')));
document.addEventListener('focusout', () => document.documentElement.classList.remove('ngetik'));
let lamaDiam = 0; try { lamaDiam = +localStorage.getItem('scm_aktif') || 0; } catch (e) {}
if (saya && saya.token && lamaDiam && Date.now() - lamaDiam >= DIAM.batas) keluar('Anda keluar otomatis karena tidak ada aktivitas selama 15 menit.');
else if (saya && saya.token) { catatAktif(true); mulai(); } else { saya = null; tampilMasuk(); }
if (DI_GITHUB && !saya) panggilServer('info').then(x => { if (!x.admin && !saya) { ADA_ADMIN = false; tampilMasuk(); } }, () => {});      // sekaligus membangunkan server
