/* Bộ căn cứ pháp lý và quy tắc nghiệp vụ dùng trong công cụ "Thẩm tra hồ sơ đo đạc".
   Cập nhật đến 29/11/2026. Nội dung tóm lược (không phải nguyên văn) — khi ra văn bản phải đối chiếu văn bản gốc.
   Claude chỉ được viện dẫn căn cứ bằng mã (id) có trong danh sách CAN_CU dưới đây. */
(function (root) {
  'use strict';

  const CAP_NHAT = '29/11/2026';

  const VAN_BAN = [
    { id: 'LDD', ten: 'Luật Đất đai số 31/2024/QH15', ghi: 'hiệu lực từ 01/8/2024; đã được sửa đổi, bổ sung một số điều (các Luật số 43/2024/QH15, 47/2024/QH15, 58/2024/QH15, 71/2025/QH15, 84/2025/QH15, 93/2025/QH15, 95/2025/QH15…)' },
    { id: 'NQ254', ten: 'Nghị quyết số 254/2025/QH15 của Quốc hội', ghi: 'một số cơ chế, chính sách tháo gỡ khó khăn, vướng mắc trong tổ chức thi hành Luật Đất đai; Nghị định số 49/2026/NĐ-CP ngày 31/01/2026 quy định chi tiết' },
    { id: 'ND101', ten: 'Nghị định số 101/2024/NĐ-CP ngày 29/7/2024', ghi: 'điều tra cơ bản đất đai; đăng ký, cấp Giấy chứng nhận; hệ thống thông tin đất đai — văn bản hợp nhất số 51/VBHN-BNNMT ngày 29/4/2026' },
    { id: 'ND151', ten: 'Nghị định số 151/2025/NĐ-CP ngày 12/6/2025', ghi: 'phân định thẩm quyền của chính quyền địa phương 02 cấp, phân quyền, phân cấp trong lĩnh vực đất đai' },
    { id: 'ND226', ten: 'Nghị định số 226/2025/NĐ-CP ngày 15/8/2025', ghi: 'sửa đổi, bổ sung một số điều của các nghị định quy định chi tiết thi hành Luật Đất đai' },
    { id: 'TT26', ten: 'Thông tư số 26/2024/TT-BTNMT ngày 26/11/2024', ghi: 'quy định kỹ thuật về đo đạc lập bản đồ địa chính, hiệu lực từ 15/01/2025; được sửa đổi bởi Thông tư số 23/2025/TT-BNNMT ngày 20/6/2025' },
    { id: 'TT10', ten: 'Thông tư số 10/2024/TT-BTNMT ngày 31/7/2024', ghi: 'hồ sơ địa chính, Giấy chứng nhận' },
    { id: 'NQ667', ten: 'Nghị quyết số 66.7/2025/NQ-CP ngày 15/11/2025', ghi: 'cắt giảm, đơn giản hóa thủ tục hành chính dựa trên dữ liệu; áp dụng từ 01/01/2026 đến hết 28/02/2027' },
    { id: 'PT116', ten: 'Quyết định số 116/2025/QĐ-UBND ngày 01/12/2025 của UBND tỉnh Phú Thọ', ghi: 'quy định cụ thể một số điều của Luật Đất đai, hiệu lực từ 15/12/2025 (Điều 11: tách thửa, hợp thửa)' },
    { id: 'CT299', ten: 'Chỉ thị số 299/TTg ngày 10/11/1980 của Thủ tướng Chính phủ', ghi: 'đo đạc, phân hạng và đăng ký ruộng đất — nguồn gốc bản đồ, sổ sách 299' }
  ];

  const LUU_Y_CHUNG = [
    'Luật Đất đai (sửa đổi) đã được Quốc hội thông qua ngày 21/11/2026, có hiệu lực từ 01/7/2027 (trừ một số quy định). Hồ sơ hiện nay vẫn áp dụng Luật Đất đai 2024 và các văn bản hướng dẫn; cần cập nhật công cụ khi luật mới có hiệu lực.',
    'Danh mục thành phần hồ sơ trong công cụ tổng hợp theo văn bản trung ương; khi tiếp nhận phải đối chiếu bộ thủ tục hành chính lĩnh vực đất đai do UBND tỉnh Phú Thọ công bố.',
    'Theo Nghị quyết 66.7/2025/NQ-CP, giấy tờ đã khai thác được từ cơ sở dữ liệu (căn cước, dữ liệu dân cư, dữ liệu Giấy chứng nhận…) không yêu cầu người dân nộp; chỉ yêu cầu bổ sung khi không khai thác được hoặc dữ liệu không đầy đủ, chính xác.'
  ];

  /* Căn cứ viện dẫn — tóm lược bằng lời của công cụ. */
  const CAN_CU = {
    'LDD-133': { vb: 'Luật Đất đai 2024', dk: 'Điều 133', nd: 'Các trường hợp phải đăng ký biến động đất đai, trong đó có thay đổi về ranh giới, diện tích, số hiệu, địa chỉ thửa đất đã được cấp Giấy chứng nhận.' },
    'LDD-135-6': { vb: 'Luật Đất đai 2024', dk: 'khoản 6 Điều 135', nd: 'Diện tích đo đạc thực tế chênh lệch với giấy tờ hoặc Giấy chứng nhận đã cấp: nếu ranh giới thửa đất không thay đổi và không có tranh chấp với người sử dụng đất liền kề thì khi cấp hoặc cấp đổi Giấy chứng nhận, diện tích xác định theo số liệu đo đạc thực tế; nếu đo đạc lại mà ranh giới có thay đổi so với thời điểm có giấy tờ và diện tích thực tế lớn hơn thì phần chênh lệch nhiều hơn được xem xét cấp Giấy chứng nhận theo quy định; Giấy chứng nhận đã cấp mà vị trí không chính xác thì rà soát, cấp đổi Giấy chứng nhận cho người sử dụng đất.' },
    'LDD-137': { vb: 'Luật Đất đai 2024', dk: 'Điều 137 (điểm đ, e khoản 1)', nd: 'Giấy tờ về quyền sử dụng đất làm căn cứ cấp Giấy chứng nhận, gồm cả sổ mục kê, sổ kiến điền lập trước ngày 18/12/1980 có tên người sử dụng đất và một trong các giấy tờ lập trong quá trình đăng ký ruộng đất theo Chỉ thị 299/TTg (biên bản xét duyệt của Hội đồng đăng ký ruộng đất cấp xã, bản tổng hợp các trường hợp sử dụng đất hợp pháp, đơn xin đăng ký quyền sử dụng ruộng đất…).' },
    'LDD-152': { vb: 'Luật Đất đai 2024', dk: 'Điều 152', nd: 'Đính chính Giấy chứng nhận khi có sai sót thông tin về người sử dụng đất hoặc về thửa đất, tài sản so với hồ sơ đăng ký đã được kiểm tra, xác nhận (khoản 1); các trường hợp Nhà nước thu hồi Giấy chứng nhận đã cấp, trong đó có Giấy chứng nhận cấp không đúng quy định của pháp luật đất đai (khoản 2), cùng trình tự, thẩm quyền thu hồi tại các khoản tiếp theo; việc thu hồi, hủy Giấy chứng nhận không thuộc các trường hợp tại khoản 2 chỉ thực hiện khi có bản án, quyết định của Tòa án.' },
    'LDD-220': { vb: 'Luật Đất đai 2024', dk: 'Điều 220', nd: 'Nguyên tắc, điều kiện tách thửa, hợp thửa: thửa đất đã được cấp Giấy chứng nhận; còn thời hạn sử dụng đất; không có tranh chấp, không bị kê biên để bảo đảm thi hành án; bảo đảm có lối đi, kết nối với đường giao thông công cộng hiện có, cấp thoát nước và nhu cầu thiết yếu hợp lý; các thửa sau tách phải bảo đảm diện tích tối thiểu với loại đất đang sử dụng theo quy định của UBND cấp tỉnh.' },
    'LDD-235': { vb: 'Luật Đất đai 2024', dk: 'Điều 235', nd: 'Hòa giải tranh chấp đất đai: Nhà nước khuyến khích các bên tự hòa giải hoặc hòa giải ở cơ sở; trước khi cơ quan có thẩm quyền giải quyết, tranh chấp phải được hòa giải tại Ủy ban nhân dân cấp xã theo quy định.' },
    'NQ254-11-3': { vb: 'Nghị quyết 254/2025/QH15', dk: 'khoản 3 Điều 11', nd: 'Tách thửa phải bảo đảm có lối đi kết nối với đường giao thông công cộng, hoặc được người sử dụng đất liền kề đồng ý cho đi qua để kết nối với đường giao thông công cộng.' },
    'ND101-7': { vb: 'Nghị định 101/2024/NĐ-CP', dk: 'Điều 7', nd: 'Hồ sơ tách thửa, hợp thửa: Đơn đề nghị Mẫu số 01/ĐK; Bản vẽ tách thửa, hợp thửa Mẫu số 02/ĐK do Văn phòng/Chi nhánh Văn phòng đăng ký đất đai hoặc đơn vị đo đạc có Giấy phép về hoạt động đo đạc, thành lập bản đồ địa chính lập; Giấy chứng nhận đã cấp; văn bản của cơ quan có thẩm quyền thể hiện nội dung tách, hợp thửa (nếu có). Chi nhánh kiểm tra và xác nhận "Đủ điều kiện tách thửa đất, hợp thửa đất như bản vẽ gửi kèm" vào đơn và bản vẽ; trường hợp tách thửa có thay đổi người sử dụng đất thì chuyển cho người sử dụng đất để ký kết hợp đồng, văn bản giao dịch.' },
    'ND101-28': { vb: 'Nghị định 101/2024/NĐ-CP', dk: 'khoản 1 Điều 28; Điều 31', nd: 'Hồ sơ đăng ký đất đai lần đầu: Đơn Mẫu số 04/ĐK (Mẫu 05/ĐK đối với tổ chức); một trong các giấy tờ quy định tại Điều 137, khoản 4, 5 Điều 148, khoản 4, 5 Điều 149 Luật Đất đai (nếu có) và giấy tờ khác theo từng trường hợp. Nơi chưa có bản đồ địa chính, Chi nhánh kiểm tra, ký duyệt mảnh trích đo hoặc thực hiện trích đo bản đồ địa chính.' },
    'ND101-30': { vb: 'Nghị định 101/2024/NĐ-CP', dk: 'Điều 30', nd: 'Thành phần hồ sơ đăng ký biến động: Đơn đăng ký biến động Mẫu số 11/ĐK, Giấy chứng nhận đã cấp và giấy tờ liên quan đến nội dung biến động; trường hợp diện tích tăng thêm thì kèm giấy tờ chứng minh phần diện tích tăng thêm (nếu có).' },
    'ND101-38': { vb: 'Nghị định 101/2024/NĐ-CP', dk: 'Điều 38', nd: 'Cấp đổi Giấy chứng nhận, trong đó có trường hợp thay đổi kích thước các cạnh, diện tích, số hiệu thửa đất do đo đạc lập bản đồ địa chính, trích đo địa chính mà ranh giới thửa đất không thay đổi (điểm i khoản 1). Hồ sơ gồm Đơn Mẫu số 11/ĐK và Giấy chứng nhận đã cấp. Với Giấy chứng nhận cấp không đúng vị trí, Văn phòng/Chi nhánh kiểm tra thực địa, đối chiếu hồ sơ đăng ký, cấp Giấy chứng nhận để xác định đúng vị trí thửa đất.' },
    'ND101-45': { vb: 'Nghị định 101/2024/NĐ-CP', dk: 'khoản 2 Điều 45', nd: 'Hồ sơ đính chính khi người được cấp phát hiện Giấy chứng nhận có sai sót: Đơn Mẫu số 11/ĐK, bản gốc Giấy chứng nhận đã cấp và giấy tờ chứng minh sai sót.' },
    'ND151': { vb: 'Nghị định 151/2025/NĐ-CP', dk: '', nd: 'Phân định thẩm quyền giữa cấp tỉnh và cấp xã trong lĩnh vực đất đai từ 01/7/2025 (thay thẩm quyền cấp huyện trước đây).' },
    'TT26-3': { vb: 'Thông tư 26/2024/TT-BTNMT', dk: 'Điều 3; Phụ lục 01', nd: 'Bản đồ địa chính lập ở hệ VN-2000, múi chiếu 3°, kinh tuyến trục theo tỉnh (Vĩnh Phúc cũ 105°00′, Phú Thọ cũ 104°45′).' },
    'TT26-8': { vb: 'Thông tư 26/2024/TT-BTNMT', dk: 'Điều 8; Phụ lục 03, 04', nd: 'Yêu cầu độ chính xác bản đồ địa chính: sai số vị trí điểm ranh giới so với điểm khống chế đo vẽ gần nhất (khoản 3); sai số tương hỗ giữa hai đỉnh thửa so với kích thước đo tại thực địa (khoản 4, Phụ lục 03); giới hạn sai diện tích thửa trên bản đồ số so với diện tích đo trực tiếp tại thực địa (khoản 5, Phụ lục 04); khi đo đạc, chỉnh lý đơn lẻ có thể quy định chặt hơn (khoản 7).' },
    'TT26-13': { vb: 'Thông tư 26/2024/TT-BTNMT', dk: 'Điều 13; Phụ lục 12', nd: 'Xác định ranh giới thửa đất tại thực địa theo hiện trạng quản lý, sử dụng; lập Bản mô tả ranh giới, mốc giới thửa đất (Phụ lục 12).' },
    'TT26-17': { vb: 'Thông tư 26/2024/TT-BTNMT', dk: 'Điều 17', nd: 'Chỉnh lý thửa đất: khi kích thước, diện tích thay đổi vượt sai số tại khoản 4, 5 Điều 8 thì kiểm tra, đối chiếu thửa trên bản đồ địa chính với hồ sơ thửa đất; hồ sơ đủ thông tin (tọa độ, cạnh, khoảng cách) thì chỉnh lý theo hồ sơ; không đủ thì xác định và đo đạc ranh giới tại thực địa theo Điều 13; kết quả thể hiện trong Phiếu đo đạc chỉnh lý thửa đất (Phụ lục 17), có xác nhận của người sử dụng đất và Văn phòng/Chi nhánh Văn phòng đăng ký đất đai.' },
    'TT26-PL17': { vb: 'Thông tư 26/2024/TT-BTNMT', dk: 'Phụ lục 17', nd: 'Phiếu đo đạc chỉnh lý thửa đất gồm: số thửa, tờ, diện tích, loại đất, hình thức sử dụng; địa chỉ thửa; người sử dụng, quản lý đất và địa chỉ; giấy tờ về quyền sử dụng đất (loại, diện tích, loại đất trên giấy tờ); tình hình thay đổi ranh giới so với khi có giấy tờ; diện tích, loại đất sau chỉnh lý; sơ đồ thửa; tọa độ đỉnh và kích thước cạnh (khi đo ở hệ VN-2000).' },
    'TT26-PL19': { vb: 'Thông tư 26/2024/TT-BTNMT', dk: 'Phụ lục 19', nd: 'Trích lục bản đồ địa chính (hoặc mảnh trích đo) gồm: thửa, tờ hoặc mảnh trích đo, địa danh; diện tích, loại đất, tài liệu đo đạc; người sử dụng, quản lý đất; tình trạng cấp Giấy chứng nhận; tình hình thay đổi ranh giới; sơ đồ thửa; tọa độ đỉnh, kích thước cạnh (khi ở hệ VN-2000).' },
    'PT116-11': { vb: 'QĐ 116/2025/QĐ-UBND tỉnh Phú Thọ', dk: 'khoản 3 Điều 11 Quy định kèm theo', nd: 'Diện tích, kích thước tối thiểu sau tách thửa: đất ở tại đô thị 50 m², cạnh tiếp giáp đường (lối đi) ≥ 3,5 m, chiều sâu ≥ 4 m; đất ở tại nông thôn 80 m², cạnh ≥ 4 m, sâu ≥ 5 m; đất trồng lúa, cây hằng năm, cây lâu năm, nuôi trồng thủy sản, chăn nuôi tập trung, nông nghiệp khác 200 m²; đất rừng sản xuất 1.000 m²; đất rừng phòng hộ, đặc dụng không tách; đất thương mại, dịch vụ: phường 100 m² (sâu ≥ 4 m), xã 200 m² (sâu ≥ 6 m); đất cơ sở sản xuất phi nông nghiệp: phường 500 m² (sâu ≥ 8 m), xã 1.000 m² (sâu ≥ 10 m); có ngoại lệ (tặng cho Nhà nước, cộng đồng, mở rộng đường; chuyển quyền trong dự án).' },
    'NQ667': { vb: 'Nghị quyết 66.7/2025/NQ-CP', dk: '', nd: 'Thay thế, cắt giảm thành phần hồ sơ bằng dữ liệu khai thác từ cơ sở dữ liệu quốc gia, chuyên ngành; không khai thác được hoặc thông tin không đầy đủ, chính xác thì mới yêu cầu bổ sung.' },
    'CT299': { vb: 'Chỉ thị 299/TTg', dk: '', nd: 'Công tác đo đạc, đăng ký ruộng đất theo Chỉ thị 299/TTg lập bản đồ, sổ mục kê, sổ đăng ký ruộng đất; các giấy tờ lập trong quá trình này được Luật Đất đai 2024 công nhận là giấy tờ về quyền sử dụng đất (điểm e khoản 1 Điều 137) và là tài liệu để đối chiếu nguồn gốc, vị trí sử dụng đất.' }
  };

  /* Loại giấy tờ để Claude phân loại từng trang scan. */
  const LOAI_GIAY_TO = [
    ['don_do_dac', 'Đơn/phiếu đề nghị đo đạc, trích đo (mẫu của đơn vị)'],
    ['don_01dk', 'Đơn đề nghị tách thửa, hợp thửa (Mẫu 01/ĐK)'],
    ['ban_ve_02dk', 'Bản vẽ tách thửa, hợp thửa (Mẫu 02/ĐK)'],
    ['don_04dk', 'Đơn đăng ký đất đai, tài sản (Mẫu 04/ĐK, 05/ĐK)'],
    ['don_11dk', 'Đơn đăng ký biến động (Mẫu 11/ĐK)'],
    ['gcn', 'Giấy chứng nhận (các mẫu)'],
    ['giay_to_qsdd', 'Giấy tờ về quyền sử dụng đất khác (Điều 137)'],
    ['hop_dong', 'Hợp đồng, văn bản chuyển quyền, phân chia di sản'],
    ['van_ban_tham_quyen', 'Văn bản của cơ quan có thẩm quyền (bản án, quyết định)'],
    ['uy_quyen', 'Giấy ủy quyền, hợp đồng ủy quyền'],
    ['nhan_than', 'Giấy tờ nhân thân'],
    ['mo_ta_ranh_gioi', 'Bản mô tả ranh giới, mốc giới thửa đất'],
    ['loi_di', 'Văn bản đồng ý cho đi qua, lối đi chung'],
    ['bien_ban', 'Biên bản khác (hòa giải, xác minh…)'],
    ['trich_luc', 'Trích lục bản đồ địa chính, mảnh trích đo'],
    ['phieu_17', 'Phiếu đo đạc chỉnh lý thửa đất'],
    ['ban_do_299', 'Bản đồ 299 (bản sao, ảnh chụp)'],
    ['so_muc_ke', 'Sổ mục kê'],
    ['so_cap_gcn', 'Sổ cấp Giấy chứng nhận'],
    ['so_dia_chinh', 'Sổ địa chính, sổ đăng ký ruộng đất'],
    ['ban_do_vn2000', 'Bản đồ địa chính VN-2000 (bản in, ảnh chụp)'],
    ['tai_chinh', 'Chứng từ nghĩa vụ tài chính'],
    ['khac', 'Giấy tờ khác']
  ];

  /* Thủ tục và thành phần hồ sơ. loai: mã giấy tờ được coi là đáp ứng mục đó. */
  const THU_TUC = [
    {
      id: 'do_dac', ten: 'Đo đạc, trích đo thửa đất theo yêu cầu',
      mo_ta: 'Dịch vụ đo đạc, trích đo, xác định ranh giới phục vụ nhu cầu của người sử dụng đất.',
      can_cu: ['TT26-13', 'TT26-17', 'TT26-PL17', 'TT26-PL19'],
      thanh_phan: [
        { id: 'don', ten: 'Đơn/phiếu đề nghị đo đạc (theo mẫu của đơn vị)', bat_buoc: true, loai: ['don_do_dac', 'don_01dk', 'don_11dk', 'don_04dk'] },
        { id: 'giayto', ten: 'Giấy chứng nhận hoặc giấy tờ về quyền sử dụng đất (để đối chiếu)', bat_buoc: true, loai: ['gcn', 'giay_to_qsdd'] },
        { id: 'uyquyen', ten: 'Giấy ủy quyền (nếu người nộp không phải người sử dụng đất)', bat_buoc: false, loai: ['uy_quyen'] },
        { id: 'mota', ten: 'Bản mô tả ranh giới, mốc giới thửa đất (lập khi đo tại thực địa)', bat_buoc: false, sau_do: true, loai: ['mo_ta_ranh_gioi'], can_cu: 'TT26-13' }
      ]
    },
    {
      id: 'tach_hop', ten: 'Tách thửa, hợp thửa đất',
      mo_ta: 'Đề nghị tách một thửa thành nhiều thửa hoặc hợp nhiều thửa thành một thửa.',
      can_cu: ['ND101-7', 'LDD-220', 'NQ254-11-3', 'PT116-11'],
      thanh_phan: [
        { id: 'don01', ten: 'Đơn đề nghị tách thửa, hợp thửa (Mẫu số 01/ĐK)', bat_buoc: true, loai: ['don_01dk'], can_cu: 'ND101-7' },
        { id: 'banve02', ten: 'Bản vẽ tách thửa, hợp thửa (Mẫu số 02/ĐK) do Chi nhánh VPĐK hoặc đơn vị đo đạc có giấy phép lập', bat_buoc: true, loai: ['ban_ve_02dk'], can_cu: 'ND101-7' },
        { id: 'gcn', ten: 'Giấy chứng nhận đã cấp', bat_buoc: true, loai: ['gcn'], can_cu: 'ND101-7' },
        { id: 'vbtq', ten: 'Văn bản của cơ quan có thẩm quyền thể hiện nội dung tách, hợp thửa (nếu có)', bat_buoc: false, loai: ['van_ban_tham_quyen'], can_cu: 'ND101-7' },
        { id: 'loidi', ten: 'Văn bản người sử dụng đất liền kề đồng ý cho đi qua (khi không có lối đi riêng)', bat_buoc: false, loai: ['loi_di'], can_cu: 'NQ254-11-3' },
        { id: 'uyquyen', ten: 'Giấy ủy quyền (nếu có)', bat_buoc: false, loai: ['uy_quyen'] }
      ]
    },
    {
      id: 'cap_doi', ten: 'Cấp đổi Giấy chứng nhận do đo đạc lại hoặc cấp không đúng vị trí',
      mo_ta: 'Thay đổi kích thước cạnh, diện tích, số hiệu thửa do đo đạc mà ranh giới không đổi; hoặc Giấy chứng nhận đã cấp có vị trí không chính xác.',
      can_cu: ['ND101-38', 'LDD-135-6'],
      thanh_phan: [
        { id: 'don11', ten: 'Đơn đăng ký biến động (Mẫu số 11/ĐK)', bat_buoc: true, loai: ['don_11dk'], can_cu: 'ND101-38' },
        { id: 'gcn', ten: 'Giấy chứng nhận đã cấp (bản gốc)', bat_buoc: true, loai: ['gcn'], can_cu: 'ND101-38' },
        { id: 'uyquyen', ten: 'Giấy ủy quyền (nếu có)', bat_buoc: false, loai: ['uy_quyen'] }
      ]
    },
    {
      id: 'bien_dong', ten: 'Đăng ký biến động do thay đổi ranh giới, diện tích',
      mo_ta: 'Ranh giới thay đổi so với giấy tờ, diện tích tăng thêm hoặc giảm.',
      can_cu: ['LDD-133', 'LDD-135-6', 'ND101-30'],
      thanh_phan: [
        { id: 'don11', ten: 'Đơn đăng ký biến động (Mẫu số 11/ĐK)', bat_buoc: true, loai: ['don_11dk'], can_cu: 'ND101-30' },
        { id: 'gcn', ten: 'Giấy chứng nhận đã cấp', bat_buoc: true, loai: ['gcn'], can_cu: 'ND101-30' },
        { id: 'tangthem', ten: 'Giấy tờ chứng minh phần diện tích tăng thêm (nếu có)', bat_buoc: false, loai: ['giay_to_qsdd', 'hop_dong', 'so_muc_ke', 'so_dia_chinh'], can_cu: 'ND101-30' },
        { id: 'uyquyen', ten: 'Giấy ủy quyền (nếu có)', bat_buoc: false, loai: ['uy_quyen'] }
      ]
    },
    {
      id: 'lan_dau', ten: 'Đăng ký đất đai, cấp Giấy chứng nhận lần đầu',
      mo_ta: 'Thửa đất chưa được cấp Giấy chứng nhận.',
      can_cu: ['ND101-28', 'LDD-137'],
      thanh_phan: [
        { id: 'don04', ten: 'Đơn đăng ký đất đai, tài sản gắn liền với đất (Mẫu số 04/ĐK; tổ chức: Mẫu 05/ĐK)', bat_buoc: true, loai: ['don_04dk'], can_cu: 'ND101-28' },
        { id: 'giayto', ten: 'Giấy tờ về quyền sử dụng đất theo Điều 137 Luật Đất đai (nếu có), gồm giấy tờ 299, sổ mục kê trước 18/12/1980', bat_buoc: false, loai: ['giay_to_qsdd', 'so_muc_ke', 'so_dia_chinh', 'so_cap_gcn'], can_cu: 'LDD-137' },
        { id: 'trichdo', ten: 'Mảnh trích đo bản đồ địa chính (nơi chưa có bản đồ địa chính; Chi nhánh thực hiện hoặc ký duyệt)', bat_buoc: false, loai: ['trich_luc'], can_cu: 'ND101-28' },
        { id: 'taichinh', ten: 'Chứng từ, giấy tờ về nghĩa vụ tài chính (nếu có)', bat_buoc: false, loai: ['tai_chinh'] },
        { id: 'uyquyen', ten: 'Giấy ủy quyền (nếu có)', bat_buoc: false, loai: ['uy_quyen'] }
      ]
    },
    {
      id: 'dinh_chinh', ten: 'Đính chính Giấy chứng nhận',
      mo_ta: 'Giấy chứng nhận có sai sót thông tin so với hồ sơ đăng ký.',
      can_cu: ['LDD-152', 'ND101-45'],
      thanh_phan: [
        { id: 'don11', ten: 'Đơn đăng ký biến động (Mẫu số 11/ĐK)', bat_buoc: true, loai: ['don_11dk'], can_cu: 'ND101-45' },
        { id: 'gcn', ten: 'Bản gốc Giấy chứng nhận đã cấp', bat_buoc: true, loai: ['gcn'], can_cu: 'ND101-45' },
        { id: 'chungminh', ten: 'Giấy tờ chứng minh sai sót', bat_buoc: true, loai: ['giay_to_qsdd', 'so_cap_gcn', 'so_dia_chinh', 'so_muc_ke', 'trich_luc', 'nhan_than', 'van_ban_tham_quyen'], can_cu: 'ND101-45' },
        { id: 'uyquyen', ten: 'Giấy ủy quyền (nếu có)', bat_buoc: false, loai: ['uy_quyen'] }
      ]
    }
  ];

  /* Phụ lục 03 TT 26/2024: sai số tương hỗ giữa 02 đỉnh thửa (cm). Mỗi dải: [cận dưới D (m), cận trên, giá trị tại cận dưới hoặc null nếu cộng dồn, số cm thêm cho mỗi 1 m]. */
  const PL03 = {
    200: { base: [2.0, 1.5], bands: [[2.0, 8.0, 0.6], [8.0, 15, 0.25], [15, 30, 0.2], [30, 50, 0.15], [50, Infinity, 0.1]] },
    500: { base: [3.0, 1.8], bands: [[3.0, 8.0, 0.65], [8.0, 15, 0.3], [15, 30, 0.25], [30, 50, 0.2], [50, Infinity, 0.1]] },
    1000: { base: [3.5, 2.0], bands: [[3.5, 10, 0.7], [10, 30, 0.3], [30, 50, 0.25], [50, Infinity, 0.1]] },
    2000: { base: [4.0, 3.0], bands: [[4.0, 10, 0.75], [10, 30, 0.35], [30, 50, 0.25], [50, Infinity, 0.1]] },
    5000: { base: [5.0, 4.0], bands: [[5.0, 10, 0.8], [10, 30, 0.4], [30, 50, 0.35], [50, Infinity, 0.15]] },
    10000: { base: [5.0, 4.0], bands: [[5.0, 10, 0.85], [10, 30, 0.45], [30, 50, 0.4], [50, Infinity, 0.2]] }
  };

  /* Phụ lục 04 TT 26/2024: giới hạn sai diện tích (m²). base: [S cận dưới, hạn sai]; bands: [từ, đến, m² thêm mỗi 10 m²]. */
  const PL04 = {
    200: { base: [30, 0.23], bands: [[30, 100, 0.07], [100, 300, 0.05], [300, 500, 0.04], [500, 1000, 0.03], [1000, 2000, 0.02], [2000, Infinity, 0.01]] },
    500: { base: [30, 0.25], bands: [[30, 100, 0.08], [100, 300, 0.05], [300, 500, 0.04], [500, 1000, 0.03], [1000, 2000, 0.02], [2000, Infinity, 0.01]] },
    1000: { base: [40, 0.35], bands: [[40, 300, 0.08], [300, 1000, 0.05], [1000, 2000, 0.04], [2000, 5000, 0.03], [5000, 10000, 0.02], [10000, Infinity, 0.01]] },
    2000: { base: [40, 0.4], bands: [[40, 300, 0.09], [300, 1000, 0.05], [1000, 2000, 0.04], [2000, 5000, 0.03], [5000, 10000, 0.02], [10000, Infinity, 0.01]] },
    5000: { base: [50, 0.5], bands: [[50, 300, 0.09], [300, 1000, 0.05], [1000, 2000, 0.04], [2000, 5000, 0.03], [5000, 10000, 0.02], [10000, Infinity, 0.01]] },
    10000: { base: [50, 0.5], bands: [[50, 300, 0.09], [300, 1000, 0.06], [1000, 2000, 0.05], [2000, 5000, 0.04], [5000, 10000, 0.03], [10000, Infinity, 0.02]] }
  };

  /* Khoản 3 Điều 8 TT 26/2024: sai số vị trí điểm ranh giới so với điểm khống chế gần nhất (cm). */
  const D8K3 = { 200: 5, 500: 7, 1000: 15, 2000: 30, 5000: 150, 10000: 300 };

  /* QĐ 116/2025/QĐ-UBND Phú Thọ, khoản 3 Điều 11. khu: 'do_thi' (phường) | 'nong_thon' (xã). */
  const TACH_THUA = {
    nhom: [
      { ma: 'O', ten: 'Đất ở', quy: { do_thi: { s: 50, rong: 3.5, sau: 4 }, nong_thon: { s: 80, rong: 4, sau: 5 } } },
      { ma: 'NN', ten: 'Đất trồng lúa, cây hằng năm, cây lâu năm, nuôi trồng thủy sản, chăn nuôi tập trung, nông nghiệp khác', quy: { do_thi: { s: 200 }, nong_thon: { s: 200 } } },
      { ma: 'RSX', ten: 'Đất rừng sản xuất', quy: { do_thi: { s: 1000 }, nong_thon: { s: 1000 } } },
      { ma: 'RPH', ten: 'Đất rừng phòng hộ, rừng đặc dụng', khong_tach: true },
      { ma: 'TMD', ten: 'Đất thương mại, dịch vụ', quy: { do_thi: { s: 100, sau: 4 }, nong_thon: { s: 200, sau: 6 } }, mat_tien: true },
      { ma: 'SKC', ten: 'Đất cơ sở sản xuất phi nông nghiệp', quy: { do_thi: { s: 500, sau: 8 }, nong_thon: { s: 1000, sau: 10 } }, mat_tien: true }
    ],
    ngoai_le: 'Không áp dụng diện tích tối thiểu khi tặng cho Nhà nước, cộng đồng dân cư, để mở rộng đường giao thông; hoặc tách để chuyển quyền một phần đất trong phạm vi dự án đầu tư theo quy định.'
  };

  /* Kinh tuyến trục (Phụ lục 01 TT 26/2024). */
  const KINH_TUYEN = [
    { gt: 105, ten: '105°00′ (Vĩnh Phúc cũ — mặc định cho bản đồ Tam Dương)' },
    { gt: 104.75, ten: '104°45′ (Phú Thọ cũ)' },
    { gt: 106, ten: '106°00′ (Hòa Bình cũ)' }
  ];

  /* Ghi chú kỹ thuật (không phải căn cứ pháp lý). */
  const GHI_CHU_299 = 'Bản đồ 299 thường đo vẽ bằng phương pháp đơn giản (thước dây, bàn đạc), không cùng hệ tọa độ VN-2000, sai lệch hình học lớn và không đồng đều; khi chồng xếp chỉ nên đánh giá vị trí tương đối với địa vật (đường, kênh mương, ao, thửa lớn), hình dạng, thửa và chủ sử dụng liền kề, không so khớp tuyệt đối từng đỉnh.';

  const PHAN_LOAI = {
    du_dieu_kien: { ten: 'Đủ điều kiện xử lý tiếp', mau: 'ok' },
    bo_sung: { ten: 'Cần bổ sung, hoàn thiện hồ sơ', mau: 'warn' },
    xac_minh: { ten: 'Cần xác minh thêm (vị trí, diện tích, ranh giới, nguồn gốc)', mau: 'warn' },
    nghi_sai_vi_tri: { ten: 'Có dấu hiệu Giấy chứng nhận cấp không đúng vị trí', mau: 'bad' },
    tranh_chap: { ten: 'Có dấu hiệu tranh chấp, chồng lấn', mau: 'bad' },
    khong_du_dk: { ten: 'Chưa đủ điều kiện theo quy định', mau: 'bad' }
  };

  const KB = { CAP_NHAT, VAN_BAN, LUU_Y_CHUNG, CAN_CU, GHI_CHU_299, LOAI_GIAY_TO, THU_TUC, PL03, PL04, D8K3, TACH_THUA, KINH_TUYEN, PHAN_LOAI };
  if (typeof module !== 'undefined' && module.exports) module.exports = KB; else root.KB = KB;
})(typeof window !== 'undefined' ? window : globalThis);
