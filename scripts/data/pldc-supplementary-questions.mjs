/**
 * Ngân hàng câu hỏi bổ sung được biên soạn chuẩn hóa cho PLĐC (Bài 1 - Bài 5).
 * Mục tiêu:
 * - Bù đủ các đơn vị kiến thức còn thiếu câu hỏi Nhận biết / Thông hiểu / Vận dụng / Phân biệt bẫy.
 * - Mỗi câu đều có đủ 9 thành phần giải thích, cân bằng vị trí đáp án A/B/C/D, độ dài phương án tương đồng,
 *   không có mẹo đoán theo độ dài hoặc từ tuyệt đối lộ đáp án.
 */

export const PLDC_SUPPLEMENTARY_QUESTIONS = [
  // ==================== BÀI 1 ====================
  {
    legacy_id: 'pldc-supp-b1-state-01',
    kuSlug: 'bai-1-state',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Trong lý luận chung về nhà nước và pháp luật, nhà nước được định nghĩa là gì?',
    options: [
      'Tổ chức xã hội tự nguyện do các hiệp hội nghề nghiệp thành lập để hỗ trợ hội viên.',
      'Tổ chức quyền lực chính trị công cộng có bộ máy chuyên biệt để quản lý dân cư trên một lãnh thổ.',
      'Cộng đồng dân cư liên kết theo huyết thống và phong tục nhằm duy trì sinh hoạt văn hóa.',
      'Hệ thống doanh nghiệp công ích cung cấp dịch vụ thiết yếu trên phạm vi cả nước.',
    ],
    correctIndex: 1,
    explanation_md:
      'Nhà nước là tổ chức quyền lực chính trị công cộng đặc biệt, có bộ máy chuyên làm nhiệm vụ cưỡng chế và quản lý dân cư theo đơn vị hành chính lãnh thổ. Các phương án khác mô tả tổ chức xã hội tự nguyện, cộng đồng huyết thống hoặc đơn vị cung ứng dịch vụ công ích nên không mang đầy đủ bản chất quyền lực công.',
    distractor_notes_md:
      'Phương án A nhầm nhà nước với hội nghề nghiệp; C nhầm với cộng đồng thị tộc/bộ lạc; D đồng nhất nhà nước với doanh nghiệp cung ứng dịch vụ.',
    key_takeaway: 'Nhà nước = tổ chức quyền lực chính trị công cộng + bộ máy chuyên biệt + quản lý dân cư theo lãnh thổ.',
    source_citation: 'Bài 1 · Mục 1.1: Khái niệm Nhà nước (Giáo trình & Tài liệu ôn tập PLĐC)',
    citeKeys: ['HP2013-D2'],
  },
  {
    legacy_id: 'pldc-supp-b1-state-02',
    kuSlug: 'bai-1-state',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Phạm vi tác động của quyền lực nhà nước trong quản lý xã hội có điểm gì khác biệt so với hội, đoàn thể?',
    options: [
      'Chỉ áp dụng đối với những cá nhân tự nguyện ký đơn xin gia nhập làm thành viên chính thức.',
      'Chỉ giới hạn trong hoạt động nội bộ của cơ quan hành chính trung ương tại thủ đô.',
      'Bao trùm toàn bộ dân cư sinh sống trên một vùng lãnh thổ và nhân danh lợi ích chung.',
      'Chỉ có hiệu lực khi được tất cả tổ chức xã hội nghề nghiệp đồng thuận phê chuẩn hàng năm.',
    ],
    correctIndex: 2,
    explanation_md:
      'Khác với hội hay câu lạc bộ chỉ ràng buộc hội viên tự nguyện, nhà nước thiết lập quyền lực công cộng bao trùm toàn bộ dân cư theo phạm vi lãnh thổ và đại diện chính thức cho toàn xã hội.',
    distractor_notes_md:
      'A và D mô tả cơ chế thành viên tự nguyện của tổ chức xã hội; B thu hẹp sai phạm vi lãnh thổ của quyền lực nhà nước.',
    key_takeaway: 'Hội, đoàn thể chỉ quản lý hội viên tự nguyện; nhà nước quản lý toàn bộ dân cư theo địa bàn lãnh thổ.',
    source_citation: 'Bài 1 · Đề luyện 2026, câu 2 & Mục 1.1 PLĐC',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b1-state-03',
    kuSlug: 'bai-1-state',
    cognitive_level: 'understand',
    difficulty: 'medium',
    stem_md: 'Vì sao quy chế sinh hoạt của một câu lạc bộ thể thao không được xem là biểu hiện của quyền lực nhà nước?',
    options: [
      'Vì câu lạc bộ chỉ tồn tại trong thời gian ngắn nên không kịp ban hành các quy định thành văn.',
      'Vì câu lạc bộ không có bộ máy quyền lực công cộng và quy chế chỉ ràng buộc hội viên tự nguyện.',
      'Vì mọi câu lạc bộ chỉ hoạt động trong lĩnh vực giải trí nên không có quy tắc xử sự chung.',
      'Vì các thành viên của câu lạc bộ đều đồng thời là công dân nên không cần quy chế riêng.',
    ],
    correctIndex: 1,
    explanation_md:
      'Quy chế của câu lạc bộ thiếu yếu tố quyền lực công cộng và bộ máy cưỡng chế nhà nước; hiệu lực của nó dựa trên sự tự nguyện gia nhập của hội viên, không tác động bắt buộc lên toàn thể dân cư trên lãnh thổ.',
    distractor_notes_md:
      'A sai vì thời gian tồn tại không phải tiêu chí; C sai vì CLB vẫn có quy tắc xử sự nội bộ; D sai vì tư cách công dân không loại trừ nội quy tự nguyện.',
    key_takeaway: 'Tiêu chí phân biệt: bộ máy quyền lực công cộng + phạm vi bắt buộc chung trên toàn lãnh thổ.',
    source_citation: 'Bài 1 · Phân biệt nhà nước với tổ chức xã hội (PLĐC)',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b1-state-04',
    kuSlug: 'bai-1-state',
    cognitive_level: 'understand',
    difficulty: 'medium',
    stem_md: 'Điểm cốt lõi nào lý giải việc nhà nước có tư cách đại diện chính thức cho toàn thể quốc gia trong quan hệ quốc tế?',
    options: [
      'Nhà nước sở hữu số lượng cán bộ hành chính đông đảo hơn mọi tập đoàn kinh tế tư nhân.',
      'Nhà nước nắm giữ quyền lực chính trị công cộng cao nhất và thực hiện chủ quyền quốc gia.',
      'Nhà nước trực tiếp điều hành toàn bộ hoạt động sản xuất kinh doanh của khu vực dân doanh.',
      'Nhà nước được hình thành dựa trên sự sáp nhập hành chính của các hội nghề nghiệp toàn quốc.',
    ],
    correctIndex: 1,
    explanation_md:
      'Nhờ nắm giữ quyền lực chính trị công cộng cao nhất gắn liền với chủ quyền lãnh thổ và dân cư, nhà nước trở thành chủ thể đại diện hợp pháp và chính thức cho cả quốc gia.',
    distractor_notes_md:
      'A sai vì số lượng nhân sự không tạo ra tư cách đại diện công quyền; C mô tả nhầm vai trò kinh doanh; D sai về nguồn gốc hình thành nhà nước.',
    key_takeaway: 'Chủ quyền quốc gia và quyền lực công cộng tạo nên tư cách đại diện chính thức của nhà nước.',
    source_citation: 'Bài 1 · Mục 1.1: Nhà nước là gì? (PLĐC)',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b1-state-05',
    kuSlug: 'bai-1-state',
    cognitive_level: 'apply',
    difficulty: 'hard',
    stem_md: 'Một hiệp hội doanh nghiệp vừa ban hành bộ quy tắc đạo đức kinh doanh áp dụng cho các đơn vị tham gia hiệp hội và áp dụng mức phạt tiền nội bộ nếu vi phạm. Nhận định nào sau đây đúng nhất?',
    options: [
      'Bộ quy tắc đó là văn bản pháp luật vì có quy định chế tài xử phạt tài chính rõ ràng.',
      'Hiệp hội đang thực hiện một phần quyền lực nhà nước thông qua ủy quyền tự nhiên.',
      'Bộ quy tắc đó chỉ là quy tắc xã hội vì không do chủ thể có thẩm quyền nhà nước ban hành.',
      'Doanh nghiệp bên ngoài hiệp hội vẫn buộc phải tuân thủ bộ quy tắc này trên toàn quốc.',
    ],
    correctIndex: 2,
    explanation_md:
      'Dù có chế tài nội bộ đối với hội viên, bộ quy tắc của hiệp hội doanh nghiệp không phải do cơ quan nhà nước có thẩm quyền ban hành và không được bảo đảm bằng quyền lực cưỡng chế nhà nước trên phạm vi toàn dân cư.',
    distractor_notes_md:
      'A nhầm chế tài hội viên với chế tài nhà nước; B tự suy diễn ủy quyền không căn cứ; D mở rộng sai phạm vi áp dụng.',
    key_takeaway: 'Chế tài nội bộ của hội/hiệp hội không đồng nghĩa với quyền lực cưỡng chế công cộng của nhà nước.',
    source_citation: 'Bài 1 · Phân biệt Nhà nước với tổ chức xã hội (PLĐC)',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b1-state-06',
    kuSlug: 'bai-1-state',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Khi phân tích một tổ chức X xem có phải là nhà nước hay không, căn cứ nào sau đây là quyết định nhất?',
    options: [
      'Tổ chức X có thu lệ phí định kỳ đối với các cá nhân đăng ký tham gia hoạt động.',
      'Tổ chức X có văn phòng đại diện đặt tại nhiều tỉnh, thành phố trực thuộc trung ương.',
      'Tổ chức X có bộ máy quyền lực công quản lý toàn bộ dân cư theo lãnh thổ và giữ chủ quyền.',
      'Tổ chức X thường xuyên tổ chức các chiến dịch thiện nguyện hỗ trợ cộng đồng địa phương.',
    ],
    correctIndex: 2,
    explanation_md:
      'Thu lệ phí, đặt nhiều chi nhánh hay làm thiện nguyện đều có thể tồn tại ở tổ chức phi nhà nước. Chỉ tổ chức có quyền lực công quản lý dân cư theo lãnh thổ, ban hành pháp luật và thực hiện chủ quyền mới là nhà nước.',
    distractor_notes_md:
      'A dễ nhầm với thu thuế (lệ phí hội không phải thuế bắt buộc); B và D cũng có ở hội/tập đoàn lớn.',
    key_takeaway: 'Muốn nhận diện nhà nước: xét bộ máy công quyền + quản lý lãnh thổ + chủ quyền + pháp luật.',
    source_citation: 'Bài 1 · Mục 1.1 & 1.2 (PLĐC)',
    citeKeys: [],
  },

  {
    legacy_id: 'pldc-supp-b1-signs-01',
    kuSlug: 'bai-1-signs',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Theo tài liệu Bài 1, đặc trưng nào sau đây là độc quyền riêng có của nhà nước nhằm bảo đảm nguồn lực vận hành bộ máy?',
    options: [
      'Kêu gọi quyên góp thiện nguyện định kỳ từ các doanh nghiệp trong nước.',
      'Đặt ra các loại thuế và tổ chức thực hiện thu thuế mang tính bắt buộc.',
      'Thu hội phí tự nguyện từ các thành viên đăng ký tham gia câu lạc bộ.',
      'Kinh doanh cổ phiếu trên thị trường chứng khoán để tăng dự trữ công.',
    ],
    correctIndex: 1,
    explanation_md:
      'Trong năm dấu hiệu đặc trưng của nhà nước, chỉ nhà nước mới có quyền đặt ra và thu các loại thuế dưới hình thức bắt buộc theo luật định đối với tổ chức, cá nhân trong phạm vi thẩm quyền.',
    distractor_notes_md:
      'A, C là nguồn thu tự nguyện; D là hoạt động tài chính thị trường, không phải dấu hiệu độc quyền nhận diện nhà nước.',
    key_takeaway: 'Đặt ra và thu thuế bắt buộc là quyền đặc thù chỉ nhà nước mới có.',
    source_citation: 'Bài 1 · PDF Đề 1 câu 25 & Đề 2 câu 8, 29',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b1-signs-02',
    kuSlug: 'bai-1-signs',
    cognitive_level: 'apply',
    difficulty: 'hard',
    stem_md: 'Một liên đoàn bóng đá quốc gia quy định mỗi câu lạc bộ tham dự giải phải đóng phí thường niên để duy trì giải đấu. Khoản thu này có thể coi là biểu hiện dấu hiệu đặt và thu thuế của nhà nước không?',
    options: [
      'Có, vì khoản phí được áp dụng bắt buộc cho mọi câu lạc bộ chuyên nghiệp.',
      'Có, nếu liên đoàn được tổ chức trên phạm vi toàn quốc và hoạt động lâu năm.',
      'Không, vì đây là phí thỏa thuận nghề nghiệp nội bộ, không phải thuế do nhà nước đặt ra.',
      'Không, vì nhà nước chỉ thu thuế trực tiếp đối với cá nhân chứ không thu tổ chức.',
    ],
    correctIndex: 2,
    explanation_md:
      'Phí tham dự giải của liên đoàn nghề nghiệp chỉ ràng buộc những chủ thể tự nguyện tham gia giải do liên đoàn tổ chức; nó không do cơ quan quyền lực nhà nước ban hành và không có tính cưỡng chế công toàn dân như thuế.',
    distractor_notes_md:
      'A nhầm tính bắt buộc theo điều lệ cuộc thi với tính bắt buộc bằng quyền lực công; D sai vì nhà nước thu thuế cả cá nhân và tổ chức.',
    key_takeaway: 'Thuế nhà nước khác hội phí/phí thành viên ở căn cứ pháp luật công và tính bắt buộc chung.',
    source_citation: 'Bài 1 · Mục 1.2: Năm dấu hiệu nhận diện (PLĐC)',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b1-signs-03',
    kuSlug: 'bai-1-signs',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Khi sáp nhập hoặc điều chỉnh ranh giới hai đơn vị hành chính cấp xã, nhà nước đang thực hiện trực tiếp dấu hiệu đặc trưng nào sau đây?',
    options: [
      'Phân chia và quản lý dân cư theo các đơn vị hành chính lãnh thổ.',
      'Thiết lập các hội nghề nghiệp mới theo từng khu vực dân cư.',
      'Ban hành bản án xét xử thay thế cho hoạt động của Tòa án địa phương.',
      'Chuyển đổi quyền sở hữu tư nhân thành tài sản công cộng địa phương.',
    ],
    correctIndex: 0,
    explanation_md:
      'Tổ chức phân chia và quản lý dân cư theo địa giới hành chính lãnh thổ (không phụ thuộc huyết thống hay nghề nghiệp) là một trong năm dấu hiệu cơ bản của nhà nước.',
    distractor_notes_md:
      'B, C, D không phản ánh bản chất việc điều chỉnh địa giới hành chính.',
    key_takeaway: 'Quản lý dân cư theo đơn vị hành chính lãnh thổ là dấu hiệu cốt lõi phân biệt nhà nước với thị tộc.',
    source_citation: 'Bài 1 · Mục 1.2: Năm dấu hiệu nhận diện (PLĐC)',
    citeKeys: ['HP2013-D110'],
  },

  {
    legacy_id: 'pldc-supp-b1-nature-01',
    kuSlug: 'bai-1-nature',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Nhà nước huy động lực lượng cứu hộ, cấp phát lương thực khẩn cấp cho vùng bị bão lũ và đầu tư mạng lưới tiêm chủng mở rộng. Hoạt động này phản ánh rõ nhất phương diện bản chất nào của nhà nước?',
    options: [
      'Tính đối ngoại và bảo vệ chủ quyền biên giới trên không.',
      'Tính xã hội trong việc giải quyết các nhu cầu chung của cộng đồng.',
      'Tính đặc quyền chính trị của các nhóm lợi ích nghề nghiệp.',
      'Tính cưỡng chế hình sự đối với người không tham gia bảo hiểm.',
    ],
    correctIndex: 1,
    explanation_md:
      'Phòng chống thiên tai, cứu trợ, y tế công cộng, bảo đảm trật tự và hạ tầng chung là những công việc phục vụ sự tồn tại và phát triển của toàn xã hội, thể hiện tính xã hội của nhà nước.',
    distractor_notes_md:
      'A sai lĩnh vực; C không phản ánh hoạt động phúc lợi công; D sai bản chất cứu trợ.',
    key_takeaway: 'Cứu trợ thiên tai, an sinh, y tế công cộng minh họa trực tiếp cho tính xã hội của nhà nước.',
    source_citation: 'Bài 1 · PDF Đề 2 câu 15 & Đề 4 câu 23',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b1-nature-02',
    kuSlug: 'bai-1-nature',
    cognitive_level: 'apply',
    difficulty: 'hard',
    stem_md: 'Trong một đề thi có nhận định: "Nhà nước xã hội chủ nghĩa Việt Nam chỉ còn tính xã hội, không còn tính giai cấp". Đánh giá nào sau đây là chuẩn xác theo lý luận Bài 1?',
    options: [
      'Đúng, vì Việt Nam hiện nay không còn sự tồn tại của các thành phần kinh tế tư nhân.',
      'Đúng, vì mọi hoạt động của nhà nước đều hướng đến phúc lợi và dịch vụ công cộng.',
      'Sai, vì mọi nhà nước đều có cả tính giai cấp và tính xã hội tồn tại song song gắn kết.',
      'Sai, vì nhà nước Việt Nam hiện chỉ chú trọng tính giai cấp và chưa phát triển tính xã hội.',
    ],
    correctIndex: 2,
    explanation_md:
      'Theo lý luận chung về nhà nước, bất kỳ kiểu nhà nước nào cũng thống nhất hai mặt bản chất: tính giai cấp (gắn với giai cấp cầm quyền và liên minh giai cấp) và tính xã hội (giải quyết các vấn đề chung của cộng đồng).',
    distractor_notes_md:
      'A và B rơi vào bẫy tuyệt đối hóa từ "chỉ"; D phủ nhận sai tính xã hội rất rõ của nhà nước.',
    key_takeaway: 'Cảnh giác với từ "chỉ": mọi nhà nước đều thống nhất cả tính giai cấp lẫn tính xã hội.',
    source_citation: 'Bài 1 · Mục 1.3: Bản chất giai cấp và bản chất xã hội (PLĐC)',
    citeKeys: ['HP2013-D2'],
  },

  {
    legacy_id: 'pldc-supp-b1-rule-01',
    kuSlug: 'bai-1-rule-of-law',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Theo Hiến pháp năm 2013, văn bản nào giữ vị trí là luật cơ bản và có hiệu lực pháp lý cao nhất tại Việt Nam?',
    options: [
      'Bộ luật Dân sự do Quốc hội thông qua theo đa số.',
      'Hiến pháp nước Cộng hòa xã hội chủ nghĩa Việt Nam.',
      'Nghị quyết liên tịch của Chính phủ và Đoàn Chủ tịch.',
      'Pháp lệnh hướng dẫn thi hành của Ủy ban Thường vụ Quốc hội.',
    ],
    correctIndex: 1,
    explanation_md:
      'Điều 119 Hiến pháp năm 2013 khẳng định Hiến pháp là luật cơ bản của nước Cộng hòa xã hội chủ nghĩa Việt Nam, có hiệu lực pháp lý cao nhất; mọi văn bản pháp luật khác phải phù hợp với Hiến pháp.',
    distractor_notes_md:
      'A, C, D đều có hiệu lực pháp lý thấp hơn Hiến pháp và phải tuân thủ Hiến pháp.',
    key_takeaway: 'Hiến pháp là luật cơ bản có hiệu lực pháp lý tối cao (Điều 119 Hiến pháp 2013).',
    source_citation: 'Bài 1 · Đề minh họa ĐHQGHN, câu 1 & Điều 119 HP 2013',
    citeKeys: ['HP2013-D119'],
  },

  {
    legacy_id: 'pldc-supp-b1-rights-01',
    kuSlug: 'bai-1-rights',
    cognitive_level: 'apply',
    difficulty: 'hard',
    stem_md: 'Do yêu cầu cấp bách phòng chống dịch bệnh truyền nhiễm nguy hiểm, cơ quan hành chính cấp huyện tự ban hành công văn hạn chế quyền tự do đi lại trên địa bàn khi chưa có quy định của luật cho phép. Theo khoản 2 Điều 14 Hiến pháp 2013, việc này đúng hay sai?',
    options: [
      'Đúng, vì lý do bảo vệ sức khỏe cộng đồng luôn cho phép chính quyền địa phương tự quyết ngay.',
      'Đúng, vì công văn hành chính có giá trị áp dụng trực tiếp ngang bằng với các văn bản luật.',
      'Sai, vì quyền con người, quyền công dân chỉ có thể bị hạn chế theo quy định của luật.',
      'Sai, vì ngay cả Quốc hội cũng không bao giờ được phép hạn chế bất kỳ quyền nào.',
    ],
    correctIndex: 2,
    explanation_md:
      'Khoản 2 Điều 14 Hiến pháp 2013 đòi hỏi hai điều kiện đồng thời: việc hạn chế quyền phải (1) "theo quy định của luật" và (2) chỉ trong trường hợp cần thiết vì lý do quốc phòng, an ninh quốc gia, trật tự, an toàn xã hội, đạo đức xã hội, sức khỏe của cộng đồng. Công văn dưới luật tự đặt hạn chế là không đúng thẩm quyền hình thức.',
    distractor_notes_md:
      'A bỏ sót điều kiện hình thức "theo quy định của luật"; B nâng khống giá trị công văn; D phủ nhận ngoại lệ hợp hiến trong khoản 2 Điều 14.',
    key_takeaway: 'Hạn chế quyền theo Khoản 2 Điều 14 HP 2013 phải đồng thời đúng LÝ DO và theo quy định của LUẬT.',
    source_citation: 'Bài 1 · Đề minh họa ĐHQGHN câu 2 & Điều 14 HP 2013',
    citeKeys: ['HP2013-D14'],
  },
  {
    legacy_id: 'pldc-supp-b1-rights-02',
    kuSlug: 'bai-1-rights',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Anh K mang quốc tịch nước ngoài đang cư trú hợp pháp tại Hà Nội. Căn cứ Hiến pháp 2013, nhận định nào sau đây phân biệt đúng quyền của anh K so với công dân Việt Nam?',
    options: [
      'Anh K không được pháp luật Việt Nam bảo đảm quyền bình đẳng trước pháp luật (Điều 16).',
      'Anh K được hưởng quyền tham gia bầu cử đại biểu Quốc hội như công dân Việt Nam.',
      'Anh K được công nhận bình đẳng trước pháp luật nhưng không có quyền chính trị gắn với quốc tịch.',
      'Anh K được tự động miễn mọi nghĩa vụ tuân theo Hiến pháp và pháp luật Việt Nam.',
    ],
    correctIndex: 2,
    explanation_md:
      'Điều 16 Hiến pháp 2013 dùng chủ thể "mọi người" (áp dụng cho cả người nước ngoài), còn các quyền gắn với tư cách công dân như tham gia quản lý nhà nước (Điều 28), bầu cử/ứng cử chỉ dành cho "công dân" có quốc tịch Việt Nam.',
    distractor_notes_md:
      'A tước nhầm quyền của "mọi người" ở Điều 16; B gắn nhầm quyền công dân cho người nước ngoài; D vi phạm nghĩa vụ tuân thủ pháp luật sở tại.',
    key_takeaway: 'Phân biệt chủ thể trong Hiến pháp 2013: "Mọi người" (Điều 16, 19) vs "Công dân" (Điều 28).',
    source_citation: 'Bài 1 · Đề minh họa ĐHQGHN câu 15 & Điều 16, 28 HP 2013',
    citeKeys: ['HP2013-D16', 'HP2013-D28'],
  },

  {
    legacy_id: 'pldc-supp-b1-dir-01',
    kuSlug: 'bai-1-direction',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Theo nội dung Bài 1, một trong những phương hướng cốt lõi để hoàn thiện Nhà nước pháp quyền XHCN Việt Nam ở cấp độ tổ chức quyền lực là gì?',
    options: [
      'Tập trung toàn bộ chức năng lập pháp, hành pháp và xét xử vào một cơ quan duy nhất.',
      'Hoàn thiện cơ chế phân công, phối hợp và kiểm soát quyền lực giữa các cơ quan nhà nước.',
      'Bãi bỏ hệ thống văn bản luật thành văn để áp dụng hoàn toàn các tập quán địa phương.',
      'Giao cho các tổ chức xã hội nghề nghiệp toàn quyền ban hành các chế tài hình sự.',
    ],
    correctIndex: 1,
    explanation_md:
      'Xây dựng và hoàn thiện Nhà nước pháp quyền XHCN Việt Nam đặt trọng tâm vào tổ chức quyền lực thống nhất đi kèm phân công rành mạch, phối hợp chặt chẽ và kiểm soát hiệu quả giữa lập pháp, hành pháp, tư pháp.',
    distractor_notes_md:
      'A đi ngược nguyên tắc phân công kiểm soát; C, D trái nguyên tắc pháp quyền và thẩm quyền công.',
    key_takeaway: 'Phương hướng tổ chức quyền lực: thống nhất + phân công + phối hợp + kiểm soát hiệu quả.',
    source_citation: 'Bài 1 · PDF Đề 1 câu 26 & Mục 1.7 PLĐC',
    citeKeys: ['HP2013-D2'],
  },
  {
    legacy_id: 'pldc-supp-b1-dir-02',
    kuSlug: 'bai-1-direction',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Ba nhóm biện pháp xây dựng Nhà nước pháp quyền XHCN Việt Nam được nêu trong tài liệu Bài 1 gắn liền với những trọng tâm nào?',
    options: [
      'Hoàn thiện pháp luật và thi hành nghiêm; kiểm soát quyền lực hiệu quả; tôn trọng và bảo đảm quyền.',
      'Mở rộng doanh nghiệp công lập; xóa bỏ thủ tục tư pháp; giảm biên chế tòa án nhân dân.',
      'Tăng số lượng văn bản dưới luật; giữ kín quy trình hành chính; hạn chế khiếu nại công dân.',
      'Phân quyền lập pháp tuyệt đối cho cấp xã; bãi bỏ chức năng giám sát tối cao của Quốc hội.',
    ],
    correctIndex: 0,
    explanation_md:
      'Tài liệu ôn tập Bài 1 nhấn mạnh ba trụ cột phương hướng: hoàn thiện hệ thống pháp luật & thi hành nghiêm minh; phân công – phối hợp – kiểm soát quyền lực; tôn trọng, bảo vệ và bảo đảm quyền con người, quyền công dân.',
    distractor_notes_md:
      'B, C, D đều nêu các biện pháp trái ngược với yêu cầu công khai, kiểm soát quyền lực và bảo đảm quyền.',
    key_takeaway: '3 hướng lớn Bài 1: Pháp luật nghiêm minh – Kiểm soát quyền lực – Bảo đảm quyền.',
    source_citation: 'Bài 1 · Mục 1.7: Phương hướng xây dựng và hoàn thiện (PLĐC)',
    citeKeys: ['HP2013-D2', 'HP2013-D3'],
  },
  {
    legacy_id: 'pldc-supp-b1-dir-03',
    kuSlug: 'bai-1-direction',
    cognitive_level: 'understand',
    difficulty: 'medium',
    stem_md: 'Vì sao việc minh bạch, công khai hóa văn bản và đơn giản hóa quy trình tra cứu lại trực tiếp phục vụ mục tiêu xây dựng Nhà nước pháp quyền?',
    options: [
      'Vì giúp người dân dễ tiếp cận, tiên liệu được hậu quả pháp lý và giảm tùy tiện khi áp dụng.',
      'Vì cho phép mỗi địa phương tự chỉnh sửa luật tùy theo điều kiện văn hóa từng thời kỳ.',
      'Vì thay thế hoàn toàn nhu cầu xét xử của hệ thống Tòa án nhân dân các cấp trong thực tế.',
      'Vì biến các quy định hành chính thành quy ước tự nguyện không cần biện pháp cưỡng chế.',
    ],
    correctIndex: 0,
    explanation_md:
      'Một trong ba vấn đề thực tế Bài 1 đặt ra là quy định khó tiếp cận khiến người dân khó bảo vệ quyền và cơ quan dễ áp dụng tùy tiện. Công khai, dễ tiếp cận giúp pháp luật có thể dự liệu và kiểm soát công quyền.',
    distractor_notes_md:
      'B phá vỡ tính thống nhất pháp luật; C và D suy diễn sai vai trò xét xử và tính cưỡng chế.',
    key_takeaway: 'Tính công khai, dễ tiếp cận và dự liệu được giúp ngăn chặn lạm quyền.',
    source_citation: 'Bài 1 · Mục 1.4 & 1.7 (PLĐC)',
    citeKeys: ['HP2013-D8'],
  },
  {
    legacy_id: 'pldc-supp-b1-dir-04',
    kuSlug: 'bai-1-direction',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Trong thực tiễn, một thủ tục cấp phép có nhiều quy định chồng chéo khiến cán bộ giải quyết tùy ý mà thiếu cơ chế hậu kiểm độc lập. Tình trạng này cần ưu tiên khắc phục bằng phương hướng nào sau đây?',
    options: [
      'Tăng cường cơ chế kiểm soát quyền lực hành chính kết hợp rà soát, thống nhất quy định pháp luật.',
      'Ngừng công bố công khai quy trình tiếp nhận hồ sơ để tránh gây tranh cãi trong nhân dân.',
      'Giao toàn bộ hoạt động thanh tra hành chính cho một hiệp hội nghề nghiệp tự nguyện điều hành.',
      'Áp dụng hình phạt tù mặc định cho mọi sai sót kỹ thuật phát sinh trong hồ sơ nộp trực tuyến.',
    ],
    correctIndex: 0,
    explanation_md:
      'Bài 1 gắn ba vấn đề thực tế với ba nhóm biện pháp tương ứng: quy định khó tiếp cận/chồng chéo -> hoàn thiện hệ thống pháp luật; thiếu kiểm soát thi hành -> tăng cường kiểm soát quyền lực.',
    distractor_notes_md:
      'B đi ngược công khai minh bạch; C chuyển giao sai chức năng công quyền; D trái nguyên tắc tương xứng trách nhiệm.',
    key_takeaway: 'Đối chiếu thực tế với 3 hướng Bài 1: Pháp luật rõ ràng + Kiểm soát thi hành + Bảo vệ quyền.',
    source_citation: 'Bài 1 · Mục 1.7: Phương hướng xây dựng và hoàn thiện (PLĐC)',
    citeKeys: ['HP2013-D8'],
  },
  {
    legacy_id: 'pldc-supp-b1-dir-05',
    kuSlug: 'bai-1-direction',
    cognitive_level: 'apply',
    difficulty: 'hard',
    stem_md: 'Khi người dân bị thu hồi quyền lợi hợp pháp do quyết định hành chính trái luật nhưng thiếu kênh khiếu nại, khởi kiện hữu hiệu, nhóm giải pháp nào theo tinh thần Bài 1 tác động trúng vấn đề nhất?',
    options: [
      'Hoàn thiện cơ chế bảo vệ, bảo đảm quyền con người, quyền công dân gắn với tài phán độc lập.',
      'Tăng mức lệ phí khởi kiện hành chính để hạn chế số lượng đơn thư gửi đến cơ quan nhà nước.',
      'Cho phép cơ quan ban hành quyết định tự giữ quyền phán quyết cuối cùng mọi khiếu nại.',
      'Thay thế việc xét xử công khai bằng thỏa thuận nội bộ không lưu hồ sơ giữa hai cơ quan.',
    ],
    correctIndex: 0,
    explanation_md:
      'Vấn đề "quyền chưa được bảo đảm hiệu quả" được giải quyết trực tiếp bằng hoàn thiện cơ chế bảo vệ quyền (khiếu nại, khởi kiện hành chính, Tòa án xét xử độc lập theo Điều 3 và Điều 103 Hiến pháp 2013).',
    distractor_notes_md:
      'B cản trở tiếp cận công lý; C vi phạm nguyên tắc không ai là thẩm phán trong chính vụ việc của mình; D mất minh bạch kiểm soát.',
    key_takeaway: 'Bảo đảm quyền hiệu quả đòi hỏi cơ chế tài phán độc lập và kênh khiếu nại/khởi kiện thuận lợi.',
    source_citation: 'Bài 1 · Mục 1.6 & 1.7 · Điều 3, 103 HP 2013',
    citeKeys: ['HP2013-D3', 'HP2013-D103'],
  },
  {
    legacy_id: 'pldc-supp-b1-pp-01',
    kuSlug: 'bai-1-people-power',
    cognitive_level: 'apply',
    difficulty: 'hard',
    stem_md: 'Quốc hội tổ chức lấy ý kiến nhân dân và quyết định trưng cầu ý dân về một dự án sửa đổi Hiến pháp quan trọng, đồng thời giao Chính phủ thi hành và chịu sự giám sát tối cao. Cơ chế này thể hiện đồng thời nguyên tắc nào trong Hiến pháp 2013?',
    options: [
      'Dân chủ trực tiếp kết hợp dân chủ đại diện, đi cùng phân công, phối hợp và kiểm soát quyền lực.',
      'Phân chia quyền lực tách rời tuyệt đối giữa trung ương và địa phương theo mô hình liên bang.',
      'Loại bỏ hoàn toàn vai trò lãnh đạo của Đảng Cộng sản Việt Nam và Mặt trận Tổ quốc.',
      'Ủy quyền toàn bộ hoạt động lập hiến cho các hội nghề nghiệp tự nguyện ở cấp tỉnh.',
    ],
    correctIndex: 0,
    explanation_md:
      'Trưng cầu ý dân thể hiện dân chủ trực tiếp (Điều 6); Quốc hội thực hiện dân chủ đại diện và giám sát Chính phủ thực hiện phân công, phối hợp, kiểm soát quyền lực thống nhất (Điều 2 Hiến pháp 2013).',
    distractor_notes_md:
      'B mô tả liên bang/tam quyền phân lập cứng; C và D trái Điều 4 và Điều 6 Hiến pháp 2013.',
    key_takeaway: 'Nhớ đủ bộ thành tố Điều 2 & Điều 6 HP 2013: Thống nhất + Phân công/Phối hợp/Kiểm soát + Dân chủ trực tiếp & đại diện.',
    source_citation: 'Bài 1 · Đề luyện 2026 câu 13, PDF Đề 3 câu 13 & Điều 2, 6 HP 2013',
    citeKeys: ['HP2013-D2', 'HP2013-D6'],
  },

  // ==================== BÀI 2 ====================
  {
    legacy_id: 'pldc-supp-b2-app-01',
    kuSlug: 'bai-2-apparatus',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Bộ máy nhà nước được hiểu chính xác là gì?',
    options: [
      'Toàn bộ các tổ chức chính trị, đoàn thể xã hội và các doanh nghiệp có vốn tư nhân.',
      'Hệ thống các cơ quan nhà nước được tổ chức theo nguyên tắc nhất định để thực hiện quyền lực công.',
      'Tổng hợp các hội quần chúng hoạt động theo điều lệ tự nguyện dưới sự bảo trợ địa phương.',
      'Riêng Chính phủ và Ủy ban nhân dân các cấp trực tiếp thực thi chức năng quản lý hành chính.',
    ],
    correctIndex: 1,
    explanation_md:
      'Bộ máy nhà nước là hệ thống các cơ quan nhà nước từ trung ương đến địa phương được tổ chức thành một chỉnh thể thống nhất để thực hiện các chức năng và nhiệm vụ của nhà nước.',
    distractor_notes_md:
      'A nhầm bộ máy nhà nước với hệ thống chính trị/khu vực tư nhân; C chỉ là đoàn thể; D bỏ sót cơ quan quyền lực, Chủ tịch nước, Tòa án và VKS.',
    key_takeaway: 'Bộ máy nhà nước chỉ gồm các CƠ QUAN NHÀ NƯỚC; phạm vi hẹp hơn hệ thống chính trị.',
    source_citation: 'Bài 2 · Mục 2.1: Bộ máy nhà nước và hệ thống chính trị',
    citeKeys: ['HP2013-D2'],
  },
  {
    legacy_id: 'pldc-supp-b2-app-02',
    kuSlug: 'bai-2-apparatus',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Trong hệ thống chính trị Việt Nam theo Hiến pháp năm 2013, thiết chế nào giữ vai trò lãnh đạo Nhà nước và xã hội?',
    options: [
      'Ủy ban Thường vụ Quốc hội.',
      'Mặt trận Tổ quốc Việt Nam.',
      'Đảng Cộng sản Việt Nam.',
      'Tòa án nhân dân tối cao.',
    ],
    correctIndex: 2,
    explanation_md:
      'Điều 4 Hiến pháp năm 2013 khẳng định Đảng Cộng sản Việt Nam là lực lượng lãnh đạo Nhà nước và xã hội. Các thiết chế còn lại thuộc cơ quan nhà nước hoặc tổ chức chính trị – xã hội.',
    distractor_notes_md:
      'A và D là cơ quan nhà nước; B là liên minh chính trị và cơ sở chính trị của chính quyền nhân dân.',
    key_takeaway: 'Hệ thống chính trị Việt Nam gồm Đảng Cộng sản Việt Nam (lãnh đạo), Nhà nước (trung tâm) và MTTQ + các đoàn thể.',
    source_citation: 'Bài 2 · Điều 4 HP 2013 & Mục 2.1 PLĐC',
    citeKeys: ['HP2013-D4'],
  },
  {
    legacy_id: 'pldc-supp-b2-app-03',
    kuSlug: 'bai-2-apparatus',
    cognitive_level: 'understand',
    difficulty: 'medium',
    stem_md: 'Sự khác biệt cơ bản nhất về phạm vi giữa "hệ thống chính trị" và "bộ máy nhà nước" ở Việt Nam hiện nay là gì?',
    options: [
      'Bộ máy nhà nước bao gồm cả các đoàn thể xã hội, còn hệ thống chính trị chỉ có Quốc hội.',
      'Hệ thống chính trị rộng hơn, gồm Đảng, Nhà nước và Mặt trận Tổ quốc cùng các tổ chức thành viên.',
      'Hai khái niệm đồng nhất hoàn toàn về chủ thể và thẩm quyền ban hành văn bản quy phạm.',
      'Hệ thống chính trị chỉ hoạt động ở cấp trung ương còn bộ máy nhà nước chỉ ở cấp địa phương.',
    ],
    correctIndex: 1,
    explanation_md:
      'Hệ thống chính trị rộng hơn bộ máy nhà nước: nó bao gồm Đảng Cộng sản Việt Nam, Nhà nước CHXHCN Việt Nam, Mặt trận Tổ quốc Việt Nam và các tổ chức chính trị – xã hội.',
    distractor_notes_md:
      'A đảo ngược hai khái niệm; C nhầm chúng là một; D tách sai theo cấp trung ương/địa phương.',
    key_takeaway: 'Bộ máy nhà nước nằm TRONG hệ thống chính trị (không đồng nhất với hệ thống chính trị).',
    source_citation: 'Bài 2 · Mục 2.1: Bộ máy nhà nước và hệ thống chính trị',
    citeKeys: ['HP2013-D4'],
  },
  {
    legacy_id: 'pldc-supp-b2-app-04',
    kuSlug: 'bai-2-apparatus',
    cognitive_level: 'understand',
    difficulty: 'medium',
    stem_md: 'Vì sao việc phân biệt cơ quan nhà nước với tổ chức chính trị – xã hội trong hệ thống chính trị có ý nghĩa quan trọng khi xét thẩm quyền pháp lý?',
    options: [
      'Vì chỉ cơ quan nhà nước mới có tư cách nhân danh Nhà nước thực hiện quyền lực công cộng.',
      'Vì tổ chức chính trị – xã hội không được phép đóng góp ý kiến vào dự thảo chính sách công.',
      'Vì cơ quan nhà nước chỉ hoạt động theo nguồn tài trợ tự nguyện từ doanh nghiệp địa phương.',
      'Vì các tổ chức chính trị – xã hội nắm giữ trực tiếp thẩm quyền xét xử các vụ án hành chính.',
    ],
    correctIndex: 0,
    explanation_md:
      'Mặc dù cùng thuộc hệ thống chính trị, chỉ các cơ quan trong bộ máy nhà nước mới nhân danh Nhà nước thực hiện quyền lực công (ban hành văn bản quy phạm, cưỡng chế, xét xử).',
    distractor_notes_md:
      'B sai vì MTTQ và đoàn thể có vai trò giám sát, phản biện xã hội; C sai về ngân sách; D nhầm thẩm quyền Tòa án.',
    key_takeaway: 'Chỉ cơ quan nhà nước mới nắm quyền lực công (ban hành PL, hành chính, xét xử).',
    source_citation: 'Bài 2 · Mục 2.1 (PLĐC)',
    citeKeys: ['HP2013-D2', 'HP2013-D4'],
  },
  {
    legacy_id: 'pldc-supp-b2-app-05',
    kuSlug: 'bai-2-apparatus',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Trong một đề bài liệt kê bốn chủ thể: Quốc hội, Chính phủ, Tòa án nhân dân tối cao và Hội Liên hiệp Phụ nữ Việt Nam. Chủ thể nào KHÔNG thuộc bộ máy nhà nước?',
    options: [
      'Quốc hội.',
      'Chính phủ.',
      'Tòa án nhân dân tối cao.',
      'Hội Liên hiệp Phụ nữ Việt Nam.',
    ],
    correctIndex: 3,
    explanation_md:
      'Hội Liên hiệp Phụ nữ Việt Nam là tổ chức chính trị – xã hội trong hệ thống chính trị, không phải cơ quan công quyền thuộc bộ máy nhà nước như Quốc hội, Chính phủ và Tòa án.',
    distractor_notes_md:
      'A (lập pháp), B (hành pháp), C (tư pháp) đều là các cơ quan thuộc bộ máy nhà nước.',
    key_takeaway: 'Hội Phụ nữ, Đoàn Thanh niên, Công đoàn, Hội Nông dân, Hội Cựu chiến binh là tổ chức CT-XH, không phải cơ quan nhà nước.',
    source_citation: 'Bài 2 · Mục 2.1: Phân biệt bộ máy nhà nước và hệ thống chính trị',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b2-app-06',
    kuSlug: 'bai-2-apparatus',
    cognitive_level: 'apply',
    difficulty: 'hard',
    stem_md: 'Cơ quan kiểm tra của một đoàn thể chính trị – xã hội ở cấp tỉnh đề nghị xử phạt hành chính trực tiếp bằng tiền đối với một cửa hàng tư nhân vì xả rác ra đường. Đề nghị này phù hợp thẩm quyền không?',
    options: [
      'Phù hợp, vì mọi chủ thể trong hệ thống chính trị đều có thẩm quyền xử phạt vi phạm hành chính.',
      'Không phù hợp, vì thẩm quyền xử phạt hành chính chỉ thuộc về cơ quan/người có thẩm quyền của Nhà nước.',
      'Phù hợp, nếu cửa hàng đó nằm trên cùng địa bàn phường với trụ sở của đoàn thể.',
      'Không phù hợp, vì hành vi xả rác chỉ có thể xử lý bằng bản án hình sự của Tòa án.',
    ],
    correctIndex: 1,
    explanation_md:
      'Đoàn thể xã hội thuộc hệ thống chính trị nhưng không nằm trong bộ máy cơ quan công quyền; thẩm quyền xử phạt vi phạm hành chính phải thuộc chủ thể nhà nước được luật giao.',
    distractor_notes_md:
      'A đánh đồng hệ thống chính trị với bộ máy nhà nước; C sai căn cứ địa lý; D sai loại vi phạm.',
    key_takeaway: 'Không đồng nhất thành viên hệ thống chính trị với chủ thể có thẩm quyền cưỡng chế hành chính.',
    source_citation: 'Bài 2 · Mục 2.1 PLĐC',
    citeKeys: [],
  },

  {
    legacy_id: 'pldc-supp-b2-local-01',
    kuSlug: 'bai-2-local',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Ở một địa phương tổ chức đầy đủ cấp chính quyền địa phương, cơ quan nào trực tiếp do Hội đồng nhân dân cùng cấp bầu ra để làm cơ quan hành chính nhà nước ở địa phương?',
    options: [
      'Ủy ban nhân dân cùng cấp.',
      'Viện kiểm sát nhân dân khu vực.',
      'Tòa án nhân dân cấp tỉnh.',
      'Mặt trận Tổ quốc cùng cấp.',
    ],
    correctIndex: 0,
    explanation_md:
      'Theo Điều 114 Hiến pháp 2013, Ủy ban nhân dân ở cấp chính quyền địa phương do HĐND cùng cấp bầu là cơ quan chấp hành của HĐND, cơ quan hành chính nhà nước ở địa phương.',
    distractor_notes_md:
      'B và C là cơ quan tư pháp độc lập ở địa bàn; D là tổ chức trong hệ thống chính trị, không phải cơ quan hành chính.',
    key_takeaway: 'HĐND (cơ quan quyền lực nhà nước ở địa phương, dân bầu) bầu ra UBND (cơ quan hành chính nhà nước ở địa phương).',
    source_citation: 'Bài 2 · Điều 113 & 114 Hiến pháp 2013',
    citeKeys: ['HP2013-D113', 'HP2013-D114'],
  },
  {
    legacy_id: 'pldc-supp-b2-local-02',
    kuSlug: 'bai-2-local',
    cognitive_level: 'apply',
    difficulty: 'hard',
    stem_md: 'Trong bản đính chính cập nhật tổ chức chính quyền địa phương 2025 được tài liệu PLĐC ghi nhận, điểm nào sau đây phản ánh đúng cấu trúc mới được nhấn mạnh?',
    options: [
      'Bổ sung thêm một cấp chính quyền hành chính trung gian độc lập giữa tỉnh và thành phố.',
      'Tổ chức mô hình chính quyền địa phương hai cấp gồm cấp tỉnh và cấp xã (cùng đơn vị đặc biệt).',
      'Xóa bỏ hoàn toàn cơ chế đại biểu dân cử Hội đồng nhân dân ở cả hai cấp địa phương.',
      'Giao cho Ủy ban nhân dân cấp xã quyền ban hành nghị định hướng dẫn thi hành luật toàn quốc.',
    ],
    correctIndex: 1,
    explanation_md:
      'Tài liệu PLĐC (Bài 2 & bản đính chính Bài 3 dẫn Luật 64/2025/QH15, 87/2025/QH15 và Điều 110 sửa đổi) ghi nhận mô hình chính quyền địa phương hai cấp: cấp tỉnh và cấp xã.',
    distractor_notes_md:
      'A trái hướng tinh gọn; C sai vì HĐND tỉnh và xã vẫn tồn tại; D sai thẩm quyền ban hành nghị định (Chính phủ).',
    key_takeaway: 'Bản cập nhật PLĐC 2025 ghi nhận chính quyền địa phương 2 cấp: cấp tỉnh & cấp xã.',
    source_citation: 'Bài 2 · PDF địa phương hai cấp & Bản đính chính Bài 3',
    citeKeys: ['HP2013-D110'],
  },

  {
    legacy_id: 'pldc-supp-b2-func-01',
    kuSlug: 'bai-2-functions',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Trong lý luận về chức năng nhà nước, chức năng xã hội của nhà nước tập trung trực tiếp vào mảng công việc nào sau đây?',
    options: [
      'Đàm phán gia nhập các tổ chức thương mại khu vực và song phương.',
      'Bảo đảm an sinh xã hội, phát triển giáo dục, y tế cộng đồng và văn hóa.',
      'Điều tiết cạnh tranh lành mạnh giữa các tập đoàn sản xuất công nghiệp.',
      'Xây dựng chiến lược phòng thủ bảo vệ chủ quyền vùng trời, vùng biển.',
    ],
    correctIndex: 1,
    explanation_md:
      'Chức năng xã hội hướng tới giải quyết các vấn đề xã hội như y tế công cộng, giáo dục, bảo hiểm – an sinh xã hội. A và D thuộc chức năng đối ngoại/quốc phòng; C thuộc chức năng kinh tế.',
    distractor_notes_md:
      'C dễ nhầm nhưng chống độc quyền, điều tiết thị trường là mục tiêu kinh tế; A và D thuộc đối ngoại – quốc phòng.',
    key_takeaway: 'An sinh, giáo dục, y tế -> Chức năng xã hội; Thị trường, cạnh tranh -> Chức năng kinh tế.',
    source_citation: 'Bài 2 · Đề minh họa ĐHQGHN, câu 3',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b2-func-02',
    kuSlug: 'bai-2-functions',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Cơ quan quản lý cạnh tranh tiến hành điều tra và xử lý thỏa thuận ấn định giá độc quyền của ba doanh nghiệp lớn để bảo vệ môi trường kinh doanh. Hoạt động này thuộc chức năng nào của nhà nước?',
    options: [
      'Chức năng kinh tế.',
      'Chức năng xã hội.',
      'Chức năng đối ngoại.',
      'Chức năng ngoại giao văn hóa.',
    ],
    correctIndex: 0,
    explanation_md:
      'Theo định hướng Bài 2 và Đề minh họa/PDF, hoạt động chống độc quyền nhằm bảo vệ cạnh tranh lành mạnh và vận hành thị trường được xếp trực tiếp vào chức năng kinh tế của nhà nước.',
    distractor_notes_md:
      'Dù bảo vệ thị trường có lợi gián tiếp cho người tiêu dùng, mục tiêu trực tiếp là cấu trúc cạnh tranh -> Chức năng kinh tế.',
    key_takeaway: 'Xác định chức năng bằng MỤC TIÊU TRỰC TIẾP: chống độc quyền = chức năng kinh tế.',
    source_citation: 'Bài 2 · Mục 2.4: Chức năng kinh tế, xã hội và đối ngoại (PLĐC)',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b2-func-03',
    kuSlug: 'bai-2-functions',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Nhà nước phê duyệt chương trình mở rộng mạng lưới trạm y tế cơ sở miễn phí khám sàng lọc cho vùng đồng bào dân tộc thiểu số và miền núi. Đây là biểu hiện rõ nhất của chức năng nào?',
    options: [
      'Chức năng đối ngoại đa phương.',
      'Chức năng xã hội.',
      'Chức năng ổn định tỷ giá tiền tệ.',
      'Chức năng phòng thủ biên giới.',
    ],
    correctIndex: 1,
    explanation_md:
      'Xây dựng mạng lưới y tế thiết yếu và chăm sóc sức khỏe nhân dân, đặc biệt nhóm yếu thế, là biểu hiện điển hình của chức năng xã hội.',
    distractor_notes_md:
      'A, C, D không gắn trực tiếp với lĩnh vực y tế cộng đồng.',
    key_takeaway: 'Đầu tư y tế cơ sở và an sinh vùng khó khăn là chức năng xã hội.',
    source_citation: 'Bài 2 · Mục 2.4 (PLĐC)',
    citeKeys: [],
  },

  {
    legacy_id: 'pldc-supp-b2-meth-01',
    kuSlug: 'bai-2-methods',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Khi phân tích hoạt động thực hiện chức năng nhà nước, tiêu chí "hình thức thực hiện chức năng" trả lời cho câu hỏi nào?',
    options: [
      'Nhà nước sử dụng thái độ cưỡng chế hay thuyết phục để tác động vào dân cư?',
      'Nhà nước được tổ chức theo cấu trúc lãnh thổ đơn nhất hay nhà nước liên bang?',
      'Hoạt động của nhà nước diễn ra qua những công việc nào (xây dựng, thực thi, bảo vệ pháp luật)?',
      'Ai giữ quyền đề cử nhân sự lãnh đạo tối cao trong cơ quan hành pháp trung ương?',
    ],
    correctIndex: 2,
    explanation_md:
      'Tài liệu Bài 2 phân biệt rõ ba khía cạnh: Chức năng (Nhà nước làm gì), Hình thức thực hiện (diễn ra qua công việc nào: xây dựng/thực thi/bảo vệ pháp luật), Phương pháp (tác động bằng cách nào: thuyết phục hay cưỡng chế).',
    distractor_notes_md:
      'A là Phương pháp; B thuộc Hình thức cấu trúc; D thuộc Chính thể.',
    key_takeaway: 'Chức năng = Làm GÌ · Hình thức = Qua CÔNG VIỆC NÀO · Phương pháp = Bằng CÁCH NÀO.',
    source_citation: 'Bài 2 · PDF Đề 1 câu 8, Đề 2 câu 7 & Đề 4 câu 11',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b2-meth-02',
    kuSlug: 'bai-2-methods',
    cognitive_level: 'apply',
    difficulty: 'hard',
    stem_md: 'Để ngăn chặn tình trạng sử dụng lòng đường trái phép, một tổ công tác địa phương quyết định áp dụng biện pháp cưỡng chế tháo dỡ theo đúng quyết định hành chính hợp pháp. Nếu đề hỏi về PHƯƠNG PHÁP thực hiện chức năng nhà nước, lựa chọn nào chính xác?',
    options: [
      'Phương pháp giáo dục tuyên truyền.',
      'Phương pháp xây dựng pháp luật.',
      'Phương pháp cưỡng chế nhà nước.',
      'Phương pháp chức năng kinh tế.',
    ],
    correctIndex: 2,
    explanation_md:
      'Việc dùng biện pháp bắt buộc theo luật định (cưỡng chế tháo dỡ) để bảo đảm quyết định được thi hành trả lời câu hỏi "bằng cách nào", nên thuộc phương pháp cưỡng chế (tránh nhầm với "bảo vệ pháp luật" là hình thức).',
    distractor_notes_md:
      'B là hình thức thực hiện; D nhầm sang lĩnh vực chức năng; A trái hẳn với hành động tháo dỡ bắt buộc.',
    key_takeaway: 'Câu hỏi hỏi "phương pháp": tìm thuyết phục / giáo dục / khuyến khích / cưỡng chế.',
    source_citation: 'Bài 2 · Mục 2.5: Chức năng, hình thức và phương pháp (PLĐC)',
    citeKeys: [],
  },

  {
    legacy_id: 'pldc-supp-b2-adm-01',
    kuSlug: 'bai-2-administration',
    cognitive_level: 'remember',
    difficulty: 'medium',
    stem_md: 'Theo tóm tắt bài đọc về tổ chức bộ máy hành chính trong Bài 2, những bất cập nào thường được chỉ ra gây cản trở hiệu quả quản lý?',
    options: [
      'Số lượng doanh nghiệp tư nhân tăng nhanh quá mức khả năng tuyển dụng.',
      'Chồng chéo thẩm quyền, nhiều tầng trung gian và phân cấp thiếu nguồn lực giám sát.',
      'Quá nhiều văn bản tập quán địa phương được áp dụng trong xét xử hành chính.',
      'Quy trình bầu cử Quốc hội diễn ra quá thường xuyên trong cùng một nhiệm kỳ.',
    ],
    correctIndex: 1,
    explanation_md:
      'Tóm tắt bài đọc về hành chính trong Bài 2 nêu ba điểm nghẽn chính: chồng chéo thẩm quyền giữa các cơ quan, nhiều tầng trung gian và phân cấp nhưng thiếu nguồn lực hoặc giám sát đi kèm.',
    distractor_notes_md:
      'A, C, D không nằm trong nội dung chẩn đoán bất cập hành chính của bài đọc.',
    key_takeaway: '3 điểm nghẽn bộ máy hành chính: Chồng chéo thẩm quyền – Tầng trung gian – Phân cấp thiếu nguồn lực/giám sát.',
    source_citation: 'Bài 2 · Mục 2.6: Hai bài đọc về bộ máy và vai trò kinh tế (PLĐC)',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b2-adm-02',
    kuSlug: 'bai-2-administration',
    cognitive_level: 'remember',
    difficulty: 'medium',
    stem_md: 'Theo bài đọc về vai trò của nhà nước trong nền kinh tế thị trường (Bài 2), vai trò trọng tâm nào nhà nước đảm nhận để hỗ trợ thị trường vận hành lành mạnh?',
    options: [
      'Hoạch định chiến lược, tạo khung pháp lý, hỗ trợ hạ tầng, bảo vệ cạnh tranh và công bằng.',
      'Trực tiếp thay thế hoàn toàn khu vực tư nhân trong mọi khâu bán lẻ tiêu dùng hàng ngày.',
      'Ấn định mức giá bán cố định đối với toàn bộ mặt hàng xa xỉ và dịch vụ giải trí cá nhân.',
      'Hạn chế đầu tư vào hạ tầng giao thông công cộng để nhường ngân sách cho trợ cấp xuất khẩu.',
    ],
    correctIndex: 0,
    explanation_md:
      'Bài đọc về vai trò kinh tế thị trường nhấn mạnh nhà nước tập trung vào hoạch định chiến lược, tạo khung pháp lý minh bạch, phát triển hạ tầng & dịch vụ công, bảo vệ cạnh tranh/người tiêu dùng và bảo đảm công bằng xã hội.',
    distractor_notes_md:
      'B, C mô tả cơ chế bao cấp mệnh lệnh; D đi ngược vai trò đầu tư hạ tầng và dịch vụ công.',
    key_takeaway: 'Kinh tế thị trường: Nhà nước tạo khung pháp lý + hạ tầng + bảo vệ cạnh tranh + công bằng xã hội.',
    source_citation: 'Bài 2 · Mục 2.6: Vai trò kinh tế của nhà nước (PLĐC)',
    citeKeys: [],
  },

  {
    legacy_id: 'pldc-supp-b2-form-01',
    kuSlug: 'bai-2-form',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Theo lý luận nhà nước và pháp luật, "hình thức nhà nước" được hợp thành từ ba tiêu chí cơ bản nào?',
    options: [
      'Hình thức chính thể, hình thức cấu trúc nhà nước và chế độ chính trị.',
      'Chức năng kinh tế, chức năng xã hội và phương pháp thực hiện quyền lực.',
      'Hệ thống cơ quan lập pháp, cơ quan hành pháp và cơ quan tư pháp.',
      'Cơ sở hạ tầng kỹ thuật, thượng tầng văn hóa và thành phần dân cư.',
    ],
    correctIndex: 0,
    explanation_md:
      'Hình thức nhà nước gồm ba yếu tố: hình thức chính thể (cách thức lập và quan hệ cơ quan quyền lực tối cao), hình thức cấu trúc (tổ chức theo lãnh thổ) và chế độ chính trị (cách thức thực hiện quyền lực).',
    distractor_notes_md:
      'B nói về chức năng/phương pháp; C là các nhánh cơ quan bộ máy; D thuộc phạm trù kinh tế – xã hội.',
    key_takeaway: '3 tiêu chí Hình thức nhà nước: Chính thể + Cấu trúc + Chế độ chính trị.',
    source_citation: 'Bài 2 · PDF Đề 3 câu 19 & Đề 4 câu 25',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b2-form-02',
    kuSlug: 'bai-2-form',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Tiêu chí "hình thức cấu trúc nhà nước" xem xét nội dung nào trong tổ chức quyền lực nhà nước?',
    options: [
      'Cách thức tổ chức và phân chia quyền lực nhà nước theo đơn vị hành chính lãnh thổ.',
      'Quy trình bầu cử hoặc kế vị để hình thành nguyên thủ quốc gia ở trung ương.',
      'Mức độ người dân tham gia phản biện và giám sát hoạt động công quyền.',
      'Số lượng nhiệm kỳ tối đa mà một thủ tướng có thể đảm nhiệm liên tiếp.',
    ],
    correctIndex: 0,
    explanation_md:
      'Hình thức cấu trúc nhà nước là cách tổ chức quyền lực theo lãnh thổ quốc gia (chia làm nhà nước đơn nhất và nhà nước liên bang; phân biệt thêm với liên minh các quốc gia).',
    distractor_notes_md:
      'B và D thuộc hình thức chính thể; C thuộc chế độ chính trị.',
    key_takeaway: 'Cấu trúc = Lãnh thổ (Đơn nhất / Liên bang); Chính thể = Quyền lực tối cao; Chế độ CT = Cách vận hành.',
    source_citation: 'Bài 2 · Mục 2.7: Ba tiêu chí hình thức nhà nước',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b2-form-03',
    kuSlug: 'bai-2-form',
    cognitive_level: 'understand',
    difficulty: 'medium',
    stem_md: 'Trong bộ tiêu chí hình thức nhà nước, "chế độ chính trị" dùng để đánh giá điều gì?',
    options: [
      'Phương pháp, thủ đoạn và cách thức thực hiện quyền lực nhà nước (dân chủ hay phản dân chủ).',
      'Thủ tục phân bổ ghế trong nghị viện giữa hai viện lập pháp ở cấp trung ương.',
      'Tỷ lệ phân chia nguồn thu ngân sách giữa chính quyền trung ương và cấp tỉnh.',
      'Thẩm quyền chứng thực điều ước quốc tế của Chủ tịch nước với các nước láng giềng.',
    ],
    correctIndex: 0,
    explanation_md:
      'Chế độ chính trị xét tổng thể phương pháp và cách thức giai cấp cầm quyền sử dụng để thực hiện quyền lực nhà nước, thể hiện qua mức độ dân chủ, quyền tham gia và kiểm soát của công dân.',
    distractor_notes_md:
      'B thuộc cơ cấu nghị viện/chính thể; C gắn với ngân sách/phân cấp; D là thẩm quyền cụ thể của nguyên thủ.',
    key_takeaway: 'Chế độ chính trị trả lời: Quyền lực được thực hiện bằng CÁCH THỨC nào (dân chủ hay phản dân chủ).',
    source_citation: 'Bài 2 · Mục 2.7 (PLĐC)',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b2-form-04',
    kuSlug: 'bai-2-form',
    cognitive_level: 'understand',
    difficulty: 'medium',
    stem_md: 'Vì sao Cộng hòa Pháp trong tài liệu ôn tập vừa được gọi là "cộng hòa hỗn hợp" lại vừa được xếp là "nhà nước đơn nhất"?',
    options: [
      'Do hai nhận định đánh giá ở hai tiêu chí độc lập khác nhau là chính thể và cấu trúc.',
      'Do Pháp thay đổi mô hình hiến pháp luân phiên hàng năm giữa các nhiệm kỳ tổng thống.',
      'Do cấu trúc đơn nhất chỉ áp dụng cho vùng thủ đô còn vùng biên giới theo chế độ liên bang.',
      'Do cách dùng thuật ngữ không thống nhất giữa bộ môn kinh tế học và bộ môn lịch sử.',
    ],
    correctIndex: 0,
    explanation_md:
      'Mỗi quốc gia luôn có thể được mô tả đồng thời trên cả ba tiêu chí của hình thức nhà nước: ở góc độ chính thể, Pháp theo mô hình cộng hòa hỗn hợp; ở góc độ cấu trúc lãnh thổ, Pháp là nhà nước đơn nhất.',
    distractor_notes_md:
      'B, C và D đều hiểu nhầm bản chất đồng thời của ba tiêu chí phân loại hình thức nhà nước.',
    key_takeaway: 'Đọc kỹ câu hỏi: một nước vừa có tên gọi Chính thể (vd: cộng hòa hỗn hợp) vừa có tên gọi Cấu trúc (vd: đơn nhất).',
    source_citation: 'Bài 2 · Mục 2.7 (PLĐC)',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b2-form-05',
    kuSlug: 'bai-2-form',
    cognitive_level: 'apply',
    difficulty: 'hard',
    stem_md: 'Đề bài yêu cầu: "Xác định hình thức cấu trúc của Nhà nước CHXHCN Việt Nam". Dựa trên đúng tiêu chí câu hỏi, đáp án nào sau đây mới là lựa chọn chính xác?',
    options: [
      'Nhà nước cộng hòa xã hội chủ nghĩa.',
      'Nhà nước đơn nhất.',
      'Nhà nước pháp quyền xã hội chủ nghĩa.',
      'Chế độ dân chủ xã hội chủ nghĩa.',
    ],
    correctIndex: 1,
    explanation_md:
      'Khi đề hỏi riêng "hình thức cấu trúc", câu trả lời phải chọn khái niệm thuộc tiêu chí cấu trúc lãnh thổ ("đơn nhất" hay "liên bang"). Phương án A, D hay C đánh lạc hướng sang chính thể hoặc chế độ/bản chất.',
    distractor_notes_md:
      'Đây là bẫy kinh điển đổi tiêu chí giữa Cấu trúc và Chính thể / Chế độ.',
    key_takeaway: 'Hỏi HÌNH THỨC CẤU TRÚC -> chỉ chọn Đơn nhất hoặc Liên bang.',
    source_citation: 'Bài 2 · PDF Đề 3 câu 19 & Đề 4 câu 25',
    citeKeys: ['HP2013-D110'],
  },
  {
    legacy_id: 'pldc-supp-b2-form-06',
    kuSlug: 'bai-2-form',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Một câu hỏi mô tả: "Quốc gia Y mở rộng kênh phản biện, bầu cử tự do và bảo đảm công dân khiếu kiện cơ quan hành chính khi ra quyết định trái luật". Đoạn mô tả phản ánh rõ nhất tiêu chí nào?',
    options: [
      'Hình thức chính thể quân chủ lập hiến.',
      'Hình thức cấu trúc nhà nước liên bang.',
      'Chế độ chính trị dân chủ.',
      'Liên minh thương mại xuyên biên giới.',
    ],
    correctIndex: 2,
    explanation_md:
      'Mức độ công dân được tham gia, phản biện, bầu cử và kiểm soát quyền lực công phản ánh trực tiếp cách thức thực hiện quyền lực — tức tiêu chí chế độ chính trị.',
    distractor_notes_md:
      'Không có dữ kiện về nhà vua (A), cấu trúc tiểu bang (B) hay cam kết đa quốc gia (D).',
    key_takeaway: 'Dấu hiệu dân chủ, quyền tham gia và kiểm soát quyền lực -> tiêu chí Chế độ chính trị.',
    source_citation: 'Bài 2 · Mục 2.7 (PLĐC)',
    citeKeys: [],
  },

  {
    legacy_id: 'pldc-supp-b2-regime-01',
    kuSlug: 'bai-2-regime',
    cognitive_level: 'apply',
    difficulty: 'hard',
    stem_md: 'Ở quốc gia Z, Tổng thống do dân trực tiếp bầu với thực quyền lớn về an ninh và đối ngoại; đồng thời vẫn có Thủ tướng đứng đầu Chính phủ và phải chịu trách nhiệm trước Nghị viện (có thể bị bỏ phiếu bất tín nhiệm). Z thuộc mô hình chính thể nào?',
    options: [
      'Cộng hòa đại nghị thuần túy.',
      'Cộng hòa tổng thống.',
      'Cộng hòa hỗn hợp (lưỡng tính).',
      'Quân chủ lập hiến đại nghị.',
    ],
    correctIndex: 2,
    explanation_md:
      'Mô hình có cả Tổng thống thực quyền do dân bầu VÀ Thủ tướng đứng đầu Chính phủ chịu trách nhiệm trước Nghị viện chính là cộng hòa hỗn hợp (như Pháp), phân biệt với cộng hòa tổng thống (Tổng thống đồng thời đứng đầu hành pháp) và cộng hòa đại nghị (Tổng thống chủ yếu nghi lễ).',
    distractor_notes_md:
      'A sai vì Tổng thống ở CH đại nghị không có thực quyền lớn như vậy; B không có Thủ tướng chịu trách nhiệm trước Nghị viện; D phải có nguyên thủ kế vị.',
    key_takeaway: 'Cộng hòa hỗn hợp = Tổng thống thực quyền + Thủ tướng & Chính phủ chịu tín nhiệm trước Nghị viện.',
    source_citation: 'Bài 2 · PDF Đề 1 câu 14, Đề 2 câu 18 & Đề 3 câu 25',
    citeKeys: [],
  },

  // ==================== BÀI 3 ====================
  {
    legacy_id: 'pldc-supp-b3-nature-01',
    kuSlug: 'bai-3-legal-nature',
    cognitive_level: 'understand',
    difficulty: 'medium',
    stem_md: 'Tính "quy phạm phổ biến" của pháp luật khác với quy tắc đạo đức hay điều lệ câu lạc bộ ở điểm nào dưới đây?',
    options: [
      'Quy phạm pháp luật được xây dựng thành chuẩn mực chung áp dụng nhiều lần cho mọi đối tượng thuộc diện.',
      'Quy phạm pháp luật chỉ có hiệu lực thi hành duy nhất một lần cho một vụ việc cụ thể rồi hết hiệu lực.',
      'Quy phạm pháp luật không cần đặt ra các quy định rõ ràng bằng câu chữ văn bản chính thức.',
      'Quy phạm pháp luật chỉ mang tính khuyến nghị mềm dẻo phụ thuộc thiện chí của từng địa phương.',
    ],
    correctIndex: 0,
    explanation_md:
      'Tính quy phạm phổ biến có nghĩa pháp luật là khuôn mẫu hành vi chung mang tính bắt buộc, áp dụng lặp đi lặp lại nhiều lần cho mọi tổ chức, cá nhân rơi vào điều kiện quy phạm dự liệu.',
    distractor_notes_md:
      'B mô tả văn bản cá biệt (không phải quy phạm); C ngược với tính xác định chặt chẽ về hình thức; D phủ nhận tính bắt buộc chung.',
    key_takeaway: 'Quy phạm phổ biến = áp dụng nhiều lần + cho mọi chủ thể trong cùng điều kiện (khác văn bản cá biệt chỉ dùng 1 lần).',
    source_citation: 'Bài 3 · Đề minh họa ĐHQGHN câu 10 & Đề luyện 2026 câu 15',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b3-nature-02',
    kuSlug: 'bai-3-legal-nature',
    cognitive_level: 'apply',
    difficulty: 'hard',
    stem_md: 'Ủy ban nhân dân tỉnh K ban hành quyết định xử phạt vi phạm hành chính đối với riêng Công ty cổ phần M vì hành vi xả thải vượt chuẩn. Quyết định này có mang tính quy phạm phổ biến của văn bản quy phạm pháp luật không?',
    options: [
      'Có, vì quyết định do cơ quan hành chính cấp tỉnh ký ban hành đúng thẩm quyền.',
      'Có, vì mức phạt tiền nhằm răn đe chung cho các doanh nghiệp khác trên địa bàn tỉnh.',
      'Không, vì quyết định chỉ giải quyết một vụ việc cá biệt áp dụng một lần cho Công ty M.',
      'Không, vì Ủy ban nhân dân tỉnh không có thẩm quyền ban hành bất kỳ văn bản pháp lý nào.',
    ],
    correctIndex: 2,
    explanation_md:
      'Quyết định xử phạt một chủ thể cụ thể cho một vụ việc xác định là văn bản áp dụng pháp luật (văn bản cá biệt), không chứa quy tắc xử sự chung áp dụng nhiều lần nên không phải văn bản quy phạm pháp luật.',
    distractor_notes_md:
      'A nhầm thẩm quyền ban hành văn bản với tính quy phạm phổ biến; B nhầm mục đích giáo dục răn đe với hiệu lực lặp lại của quy phạm; D phủ nhận sai thẩm quyền ban hành quyết định của UBND tỉnh.',
    key_takeaway: 'Cảnh giác bẫy: Văn bản do cơ quan có thẩm quyền ký nhưng chỉ giải quyết 1 vụ / 1 đối tượng = văn bản CÁ BIỆT.',
    source_citation: 'Bài 3 · Phân biệt VBQPPL và văn bản cá biệt (PLĐC)',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b3-nature-03',
    kuSlug: 'bai-3-legal-nature',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Một bản quy tắc ứng xử công cộng dùng những từ ngữ cảm tính mơ hồ như "cư xử sao cho vừa lòng láng giềng" mà không xác định rõ hành vi hay hình thức ban hành. Đặc trưng nào của pháp luật đã không được bảo đảm?',
    options: [
      'Tính xác định chặt chẽ về mặt hình thức.',
      'Tính kế thừa truyền thống dân tộc.',
      'Tính tự nguyện thỏa thuận song phương.',
      'Tính biến động linh hoạt theo thời tiết.',
    ],
    correctIndex: 0,
    explanation_md:
      'Tính xác định chặt chẽ về hình thức đòi hỏi nội dung pháp luật phải được thể hiện bằng ngôn ngữ pháp lý chuẩn xác, rõ ràng, một nghĩa và trong hình thức văn bản đúng quy trình, thẩm quyền.',
    distractor_notes_md:
      'B, C, D không phải thuộc tính cơ bản của pháp luật.',
    key_takeaway: 'Ngôn ngữ pháp lý rõ ràng, đơn nghĩa, đúng thể thức -> Tính xác định chặt chẽ về hình thức.',
    source_citation: 'Bài 3 · Đề luyện 2026 câu 15, 20 & Mục 3.1 PLĐC',
    citeKeys: [],
  },

  {
    legacy_id: 'pldc-supp-b3-sys-01',
    kuSlug: 'bai-3-legal-system',
    cognitive_level: 'apply',
    difficulty: 'hard',
    stem_md: 'Nhận định nào sau đây là ĐÚNG về mối quan hệ giữa "điều luật" (cách trình bày văn bản) và "quy phạm pháp luật" (đơn vị nội dung)?',
    options: [
      'Mỗi một điều luật trong bộ luật bắt buộc chỉ chứa trọn vẹn duy nhất một quy phạm pháp luật.',
      'Một điều luật có thể diễn đạt cả một quy phạm, một phần quy phạm hoặc nhiều quy phạm.',
      'Quy phạm pháp luật có phạm vi điều chỉnh rộng hơn so với một ngành luật độc lập.',
      'Điểm, khoản, điều là các đơn vị nội dung nằm cao hơn hệ thống ngành luật.',
    ],
    correctIndex: 1,
    explanation_md:
      'Bài 3 lưu ý tránh đồng nhất cứng nhắc giữa hình thức trình bày (điểm, khoản, điều, chương) với cấu trúc nội dung (quy phạm, chế định, ngành luật): một điều luật có thể chứa 1 phần hoặc nhiều quy phạm.',
    distractor_notes_md:
      'A rơi vào lỗi đồng nhất 1-1 máy móc; C và D đảo lộn hoàn toàn thứ bậc từ nhỏ đến lớn.',
    key_takeaway: 'Trình bày văn bản (Điểm/Khoản/Điều) != Nội dung (Quy phạm -> Chế định -> Ngành luật).',
    source_citation: 'Bài 3 · Mục 3.2: Quy phạm, chế định và ngành luật (PLĐC)',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b3-sys-02',
    kuSlug: 'bai-3-legal-system',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Nhóm quy phạm cùng điều chỉnh vấn đề "kết hôn và điều kiện kết hôn" trong Bộ luật/Luật Hôn nhân và gia đình hợp thành cấp độ nào trong cấu trúc hệ thống pháp luật?',
    options: [
      'Một điều khoản thủ tục đơn lẻ.',
      'Một chế định pháp luật.',
      'Toàn bộ hệ thống văn bản dưới luật.',
      'Một điều ước quốc tế song phương.',
    ],
    correctIndex: 1,
    explanation_md:
      'Các quy phạm pháp luật có đặc điểm giống nhau cùng điều chỉnh một nhóm quan hệ xã hội tương ứng hợp thành một chế định pháp luật; nhiều chế định hợp thành một ngành luật.',
    distractor_notes_md:
      'A nhỏ hơn quy phạm về mặt trình bày; C và D là nguồn hình thức, không phải cấu trúc nội dung chế định.',
    key_takeaway: 'Quy phạm (nhỏ nhất) -> Chế định (nhóm quy phạm cùng nhóm QHXH) -> Ngành luật (rộng hơn).',
    source_citation: 'Bài 3 · PDF Đề 2 câu 28, Đề 3 câu 29 & Đề 5 câu 23',
    citeKeys: [],
  },

  {
    legacy_id: 'pldc-supp-b3-src-01',
    kuSlug: 'bai-3-sources-of-law',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Ở Việt Nam hiện nay, loại nguồn nào đóng vai trò là nguồn thành văn chủ yếu và quan trọng nhất của pháp luật?',
    options: [
      'Văn bản quy phạm pháp luật.',
      'Tập quán truyền miệng tại cộng đồng.',
      'Các bài viết nghiên cứu học thuật cá nhân.',
      'Nghị quyết sinh hoạt nội bộ của các hội.',
    ],
    correctIndex: 0,
    explanation_md:
      'Hệ thống pháp luật Việt Nam coi văn bản quy phạm pháp luật là nguồn thành văn cơ bản và chủ yếu nhất; bên cạnh đó còn ghi nhận tập quán, án lệ, điều ước quốc tế, lẽ công bằng theo điều kiện luật định.',
    distractor_notes_md:
      'B là nguồn bổ trợ có điều kiện; C không phải nguồn pháp luật bắt buộc; D là quy tắc xã hội.',
    key_takeaway: 'Văn bản quy phạm pháp luật là nguồn thành văn chủ yếu nhất của pháp luật Việt Nam.',
    source_citation: 'Bài 3 · Đề luyện 2026 câu 18–19 & PDF Đề 1 câu 22',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b3-src-02',
    kuSlug: 'bai-3-sources-of-law',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Khi giải quyết một tranh chấp dân sự mới chưa từng có tiền lệ rõ trong hợp đồng và không có điều luật trực tiếp điều chỉnh, Thẩm phán phát hiện Hội đồng Thẩm phán TAND tối cao đã công bố một quyết định giải quyết vụ việc tương tự để hướng dẫn áp dụng thống nhất. Đó là nguồn nào?',
    options: [
      'Lẽ công bằng.',
      'Tập quán vùng miền.',
      'Án lệ.',
      'Văn bản áp dụng cá biệt hành chính.',
    ],
    correctIndex: 2,
    explanation_md:
      'Dấu hiệu nhận diện án lệ gồm: lập luận, phán quyết trong bản án/quyết định đã có hiệu lực về vụ việc cụ thể được Hội đồng Thẩm phán TAND tối cao lựa chọn, Chánh án TAND tối cao công bố để Tòa án nghiên cứu, áp dụng cho tình huống pháp lý tương tự.',
    distractor_notes_md:
      'A, B là nguồn bổ trợ khác; D thuộc cơ quan hành chính không phải phán quyết được công bố bởi TANDTC.',
    key_takeaway: 'Tình huống tương tự + bản án/quyết định được lựa chọn & công bố chính thức = Án lệ.',
    source_citation: 'Bài 3 · Mục 3.3 & 3.5 (PLĐC)',
    citeKeys: ['BLDS2015-D6'],
  },

  {
    legacy_id: 'pldc-supp-b3-auth-01',
    kuSlug: 'bai-3-authority',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Theo bản đính chính Bài 3 cập nhật Luật 64/2025/QH15 và Luật 87/2025/QH15, Ủy ban Thường vụ Quốc hội có thẩm quyền ban hành loại văn bản quy phạm pháp luật nào?',
    options: [
      'Bộ luật, Luật và Nghị định hướng dẫn.',
      'Pháp lệnh và Nghị quyết (cùng văn bản liên tịch theo thẩm quyền).',
      'Lệnh, Quyết định hành chính và Thông tư.',
      'Nghị quyết Hội đồng Thẩm phán và Quyết định UBND cấp tỉnh.',
    ],
    correctIndex: 1,
    explanation_md:
      'Bản đính chính Bài 3 ghi rõ cặp thẩm quyền: Quốc hội -> Hiến pháp, Bộ luật, Luật, Nghị quyết; Ủy ban Thường vụ Quốc hội -> Pháp lệnh, Nghị quyết; Chủ tịch nước -> Lệnh, Quyết định; Chính phủ -> Nghị định, Nghị quyết; Thủ tướng -> Quyết định.',
    distractor_notes_md:
      'A lẫn Quốc hội và Chính phủ; C lẫn Chủ tịch nước và Bộ trưởng; D lẫn TAND tối cao và địa phương.',
    key_takeaway: 'Ghi nhớ cặp đúng: UBTVQH -> Pháp lệnh, Nghị quyết | Chính phủ -> Nghị định | Thủ tướng -> Quyết định.',
    source_citation: 'Bài 3 · Bản đính chính Luật 64/2025/QH15 & 87/2025/QH15',
    citeKeys: [],
  },

  {
    legacy_id: 'pldc-supp-b3-val-01',
    kuSlug: 'bai-3-value',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Chức năng nào của pháp luật cung cấp khuôn mẫu, thước đo chuẩn mực cho các chủ thể tự điều chỉnh cách hành xử trong đời sống xã hội?',
    options: [
      'Chức năng định chuẩn và điều chỉnh hành vi.',
      'Chức năng thống kê ngân sách hàng năm.',
      'Chức năng phân bổ địa giới hành chính.',
      'Chức năng kế toán tài sản công doanh.',
    ],
    correctIndex: 0,
    explanation_md:
      'Bài 3 tổng hợp các vai trò và chức năng chính của pháp luật gồm: định chuẩn và điều chỉnh hành vi; bảo vệ quyền và lợi ích hợp pháp; đánh giá hành vi; giáo dục và cung cấp thông tin.',
    distractor_notes_md:
      'B, C, D là các nghiệp vụ quản lý cụ thể, không phải tên chức năng chung của pháp luật.',
    key_takeaway: 'Chức năng chính của PL: Điều chỉnh hành vi – Bảo vệ – Đánh giá – Giáo dục & Thông tin.',
    source_citation: 'Bài 3 · PDF Đề 2 câu 22, Đề 4 câu 22 & Đề 5 câu 14',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b3-val-02',
    kuSlug: 'bai-3-value',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Trong ba bài đọc mục 3.3 của Bài 3, việc đa dạng hóa nguồn pháp luật (bên cạnh văn bản quy phạm pháp luật còn có tập quán, án lệ, lẽ công bằng) chủ yếu nhằm giải quyết vấn đề gì?',
    options: [
      'Khắc phục khoảng trống khi luật thành văn chưa dự liệu kịp, bảo đảm tiếp cận công lý.',
      'Thay thế hoàn toàn vai trò lập pháp của Quốc hội trong các nhiệm kỳ tiếp theo.',
      'Giảm số lượng Tòa án nhân dân bằng cách chuyển mọi vụ kiện cho trọng tài cộng đồng.',
      'Miễn trừ nghĩa vụ chứng minh căn cứ cho các bên khi xảy ra tranh chấp thương mại.',
    ],
    correctIndex: 0,
    explanation_md:
      'Ba bài đọc mục 3.3 nhấn mạnh pháp luật cần đa dạng nguồn (quy tắc chung, án lệ, nguồn bổ trợ) để không bị "đứng hình" trước các quan hệ xã hội mới, hỗ trợ người dân tiếp cận công lý khi luật thành văn chưa dự liệu.',
    distractor_notes_md:
      'B, C, D phủ nhận sai hệ thống nguồn chủ yếu hoặc sai chức năng tòa án.',
    key_takeaway: 'Đa dạng nguồn giúp lấp khoảng trống lập pháp và hỗ trợ tiếp cận công lý.',
    source_citation: 'Bài 3 · Mục 3.6 & 3 bài đọc mục 3.3 (PLĐC)',
    citeKeys: ['BLDS2015-D5', 'BLDS2015-D6'],
  },
  {
    legacy_id: 'pldc-supp-b3-val-03',
    kuSlug: 'bai-3-value',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Quy định rõ ràng về mức phạt khi vi phạm nồng độ cồn giúp công dân tự cân nhắc lựa chọn phương tiện an toàn hơn trước khi tham gia tiệc tùng và dần bỏ thói quen lái xe sau khi uống rượu. Tình huống này thể hiện trực tiếp chức năng nào của pháp luật?',
    options: [
      'Chức năng giáo dục và định hướng, điều chỉnh hành vi.',
      'Chức năng phân loại văn bản quy phạm địa phương.',
      'Chức năng cấp phép hoạt động sản xuất đồ uống.',
      'Chức năng thống nhất cấu trúc liên bang quốc gia.',
    ],
    correctIndex: 0,
    explanation_md:
      'Thông qua quy định chuẩn mực công khai và hệ quả pháp lý rõ ràng, pháp luật vừa định chuẩn hành vi (lựa chọn đúng) vừa tác động giáo dục vào ý thức lâu dài của công dân.',
    distractor_notes_md:
      'B, C, D không mô tả tác động hành vi và nhận thức đối với công dân trong tình huống.',
    key_takeaway: 'Khi tình huống nhấn vào sự thay đổi nhận thức và thói quen tuân thủ -> chức năng Giáo dục & Điều chỉnh.',
    source_citation: 'Bài 3 · PDF Đề 4 câu 22 & Mục 3.6 PLĐC',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b3-val-04',
    kuSlug: 'bai-3-value',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Tòa án căn cứ vào các điều khoản về quyền sở hữu hợp pháp để tuyên buộc người chiếm giữ trái phép phải hoàn trả tài sản cho chủ sở hữu đích thực. Hoạt động này minh họa rõ nhất chức năng nào của pháp luật?',
    options: [
      'Chức năng bảo vệ quyền, lợi ích hợp pháp và cung cấp cơ sở đánh giá hành vi.',
      'Chức năng phổ biến tập quán địa phương thay thế toàn bộ hợp đồng kinh tế.',
      'Chức năng quy định thủ tục thành lập cơ quan hành pháp mới ở địa phương.',
      'Chức năng thương lượng điều ước song phương giữa hai doanh nghiệp xuất khẩu.',
    ],
    correctIndex: 0,
    explanation_md:
      'Pháp luật vừa tạo thước đo để Tòa án đánh giá hành vi chiếm giữ là đúng hay trái phép, vừa là công cụ bảo vệ quyền sở hữu hợp pháp bị xâm phạm.',
    distractor_notes_md:
      'B, C, D lệch chủ thể và nội dung tình huống.',
    key_takeaway: 'Khi Tòa án/cơ quan phân định đúng sai và khôi phục quyền -> chức năng Đánh giá & Bảo vệ.',
    source_citation: 'Bài 3 · Mục 3.6: Vai trò, giá trị và chức năng pháp luật',
    citeKeys: [],
  },

  // ==================== BÀI 4 ====================
  {
    legacy_id: 'pldc-supp-b4-norm-01',
    kuSlug: 'bai-4-norm',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Trong cấu trúc ba bộ phận truyền thống của một quy phạm pháp luật, bộ phận "Giả định" có nhiệm vụ nêu nội dung gì?',
    options: [
      'Nêu điều kiện, hoàn cảnh, thời gian, địa điểm và đối tượng áp dụng quy phạm.',
      'Nêu các hình phạt tù hoặc mức phạt tiền cụ thể áp dụng cho người vi phạm.',
      'Nêu trình tự kháng cáo, kháng nghị bản án sơ thẩm trước tòa án cấp trên.',
      'Nêu tên cơ quan có thẩm quyền ký chứng thực điều ước quốc tế song phương.',
    ],
    correctIndex: 0,
    explanation_md:
      'Ba bộ phận của quy phạm pháp luật gồm: Giả định (ai? khi nào? trong điều kiện hoàn cảnh nào?), Quy định (phải làm/được làm/cấm làm gì?), và Chế tài (hậu quả bất lợi nếu không thực hiện đúng quy định).',
    distractor_notes_md:
      'B là Chế tài; C là quy phạm thủ tục cụ thể; D là thông tin về chủ thể ký điều ước.',
    key_takeaway: 'Giả định = AI, KHI NÀO, Ở ĐÂU, ĐIỀU KIỆN NÀO.',
    source_citation: 'Bài 4 · PDF Đề 2 câu 3, 14 & Đề 3 câu 17, 24',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b4-norm-02',
    kuSlug: 'bai-4-norm',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Sự khác biệt giữa "quy phạm nội dung" và "quy phạm thủ tục" (hình thức) là gì?',
    options: [
      'Quy phạm nội dung xác định quyền, nghĩa vụ; quy phạm thủ tục nêu cách thức, trình tự thực hiện.',
      'Quy phạm nội dung do Chính phủ ban hành; quy phạm thủ tục chỉ do địa phương tự quy định.',
      'Quy phạm nội dung chỉ nằm trong Hiến pháp; quy phạm thủ tục chỉ nằm trong tập quán dân gian.',
      'Quy phạm nội dung luôn đi kèm chế tài hình sự; quy phạm thủ tục không bao giờ bắt buộc.',
    ],
    correctIndex: 0,
    explanation_md:
      'Theo tiêu chí vai trò/phân loại trong Bài 4, quy phạm nội dung quy định trực tiếp các quyền và nghĩa vụ của chủ thể, còn quy phạm thủ tục quy định trình tự, cách thức, thời hạn để thực hiện quyền và nghĩa vụ đó.',
    distractor_notes_md:
      'B, C, D tạo ra các giới hạn giả về chủ thể ban hành và tính bắt buộc.',
    key_takeaway: 'Quy phạm nội dung (quyền, nghĩa vụ GÌ) vs Quy phạm thủ tục (trình tự thực hiện NHƯ THẾ NÀO).',
    source_citation: 'Bài 4 · Mục 4.1: Cấu trúc và phân loại quy phạm',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b4-norm-03',
    kuSlug: 'bai-4-norm',
    cognitive_level: 'understand',
    difficulty: 'medium',
    stem_md: 'Vì sao khi đọc một quy phạm pháp luật, cụm từ "cấm...", "không được...", "phải..." lại giúp nhận diện nhanh loại quy phạm theo mệnh lệnh điều chỉnh?',
    options: [
      'Vì các động từ đó xác định tính chất mệnh lệnh là cấm đoán hoặc bắt buộc thay vì tùy nghi cho phép.',
      'Vì các động từ đó chứng tỏ quy phạm chỉ áp dụng cho tổ chức kinh tế chứ không áp dụng cá nhân.',
      'Vì các quy phạm dùng những động từ này không bao giờ có phần giả định đi kèm phía trước.',
      'Vì các quy phạm này luôn được áp dụng theo tinh thần khuyến khích thiện nguyện không cưỡng chế.',
    ],
    correctIndex: 0,
    explanation_md:
      'Xét theo cách thức mệnh lệnh điều chỉnh trong bộ phận Quy định: "phải/có nghĩa vụ" chỉ quy phạm bắt buộc; "cấm/không được" chỉ quy phạm cấm đoán; "có quyền/có thể" chỉ quy phạm cho phép.',
    distractor_notes_md:
      'B, C, D gán nhầm hệ quả không liên quan vào động từ mệnh lệnh.',
    key_takeaway: '"Phải" = bắt buộc · "Không được/Cấm" = cấm đoán · "Có quyền/Có thể" = cho phép.',
    source_citation: 'Bài 4 · Mục 4.1 (PLĐC)',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b4-norm-04',
    kuSlug: 'bai-4-norm',
    cognitive_level: 'understand',
    difficulty: 'medium',
    stem_md: 'Có nhất thiết cả ba bộ phận Giả định, Quy định và Chế tài đều phải xuất hiện đầy đủ trong cùng một câu văn hay điều luật cụ thể không?',
    options: [
      'Bắt buộc, nếu thiếu bất kỳ bộ phận nào trong một điều luật thì quy phạm đó vô hiệu ngay.',
      'Không nhất thiết; trên văn bản, một phần có thể nằm ở điều luật hoặc văn bản liên quan khác.',
      'Bắt buộc, trừ trường hợp điều luật đó nằm trong các văn bản tập quán không thành văn.',
      'Không cần thiết vì pháp luật hiện đại đã loại bỏ hoàn toàn vai trò của bộ phận Chế tài.',
    ],
    correctIndex: 1,
    explanation_md:
      'Về logic nội dung, quy phạm pháp luật hướng tới ba thành tố, nhưng khi thể hiện thành điều văn lập pháp, bộ phận Chế tài thường được dẫn chiếu sang điều luật khác hoặc văn bản xử phạt/hình sự khác để tránh lặp lại rườm rà.',
    distractor_notes_md:
      'A nhầm trình bày văn bản với cấu trúc logic; C sai nguồn; D phủ nhận sai vai trò chế tài.',
    key_takeaway: 'Cấu trúc 3 phần là cấu trúc logic; trên văn bản thực tế có thể tàng ẩn hoặc dẫn chiếu giữa các điều.',
    source_citation: 'Bài 4 · Mục 4.1 (PLĐC)',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b4-norm-05',
    kuSlug: 'bai-4-norm',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Xét quy định: "Người nào điều khiển xe mô tô mà không đội mũ bảo hiểm có cài quai đúng quy cách thì bị phạt tiền từ 400.000 đồng đến 600.000 đồng". Bộ phận "Người nào điều khiển xe mô tô mà không đội mũ bảo hiểm..." thuộc bộ phận nào?',
    options: [
      'Bộ phận Giả định.',
      'Bộ phận Chế tài.',
      'Phần giải thích từ ngữ.',
      'Quy phạm thủ tục hành chính.',
    ],
    correctIndex: 0,
    explanation_md:
      'Mệnh đề "Người nào điều khiển xe mô tô..." xác định chủ thể và hoàn cảnh áp dụng ("ai? khi nào?"), là bộ phận Giả định; phần "...thì bị phạt tiền..." là Chế tài (quy định ngầm là phải đội mũ bảo hiểm).',
    distractor_notes_md:
      'B là vế phạt tiền sau chữ "thì bị..."; C và D không phải bộ phận cấu trúc quy phạm.',
    key_takeaway: 'Phân tách ví dụ thực tế: Nêu chủ thể/hoàn cảnh = Giả định; Nêu hậu quả phạt = Chế tài.',
    source_citation: 'Bài 4 · PDF Đề 2 câu 3, 14 & Đề 3 câu 17, 24',
    citeKeys: [],
  },

  {
    legacy_id: 'pldc-supp-b4-cap-01',
    kuSlug: 'bai-4-capacity',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Theo lý luận Bài 4 và Bộ luật Dân sự 2015, "năng lực pháp luật" của cá nhân được hiểu là gì?',
    options: [
      'Khả năng tự mình bằng hành vi cá nhân ký kết và trực tiếp thực hiện mọi hợp đồng.',
      'Khả năng của cá nhân có quyền dân sự và nghĩa vụ dân sự theo quy định pháp luật.',
      'Trạng thái sức khỏe tinh thần đủ minh mẫn khi trực tiếp đứng trước cơ quan xét xử.',
      'Thẩm quyền đại diện cho doanh nghiệp hoặc tổ chức hành chính ký kết điều ước.',
    ],
    correctIndex: 1,
    explanation_md:
      'Năng lực pháp luật là khả năng có quyền và nghĩa vụ (có từ khi sinh ra và chấm dứt khi chết theo Điều 16 BLDS 2015); khác với năng lực hành vi là khả năng bằng chính hành vi của mình xác lập, thực hiện quyền và nghĩa vụ.',
    distractor_notes_md:
      'A mô tả năng lực hành vi; C mới chỉ là một yếu tố nhận thức; D là thẩm quyền đại diện.',
    key_takeaway: 'Năng lực pháp luật = khả năng CÓ quyền/nghĩa vụ; Năng lực hành vi = khả năng TỰ THỰC HIỆN quyền/nghĩa vụ.',
    source_citation: 'Bài 4 · PDF Đề 1 câu 4–6, Đề 5 câu 22 & Điều 16 BLDS 2015',
    citeKeys: ['BLDS2015-D16'],
  },
  {
    legacy_id: 'pldc-supp-b4-cap-02',
    kuSlug: 'bai-4-capacity',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Năng lực hành vi của một cá nhân thể hiện trực tiếp qua khả năng nào sau đây?',
    options: [
      'Khả năng bằng chính hành vi của mình xác lập, thực hiện quyền và nghĩa vụ pháp lý.',
      'Khả năng đương nhiên có tên trong sổ hộ khẩu ngay tại thời điểm vừa mới chào đời.',
      'Khả năng được thừa kế di sản của ông bà để lại mà không cần làm thủ tục gì.',
      'Khả năng giữ quyền công dân từ lúc chưa thành niên mà không phụ thuộc độ tuổi.',
    ],
    correctIndex: 0,
    explanation_md:
      'Điều 19 BLDS 2015 và Bài 4 định nghĩa năng lực hành vi dân sự của cá nhân là khả năng của cá nhân bằng hành vi của mình xác lập, thực hiện quyền và nghĩa vụ dân sự.',
    distractor_notes_md:
      'B, C mô tả tư cách thụ hưởng quyền (gắn với năng lực pháp luật); D sai thực tế về điều kiện độ tuổi.',
    key_takeaway: 'Từ khóa của Năng lực hành vi: "BẰNG HÀNH VI CỦA MÌNH xác lập, thực hiện...".',
    source_citation: 'Bài 4 · Mục 4.3 & Điều 19 BLDS 2015',
    citeKeys: ['BLDS2015-D19'],
  },
  {
    legacy_id: 'pldc-supp-b4-cap-03',
    kuSlug: 'bai-4-capacity',
    cognitive_level: 'apply',
    difficulty: 'hard',
    stem_md: 'Bé A mới 4 tuổi được ông nội tặng cho hợp pháp một mảnh đất (tài sản đứng tên quyền sở hữu). Để ký hợp đồng cho thuê mảnh đất này nhằm lấy tiền học phí cho bé A, ai sẽ xác lập giao dịch?',
    options: [
      'Bé A không thể có quyền sở hữu tài sản nào vì chưa có năng lực pháp luật dân sự.',
      'Bé A tự mình trực tiếp ký tên và chịu hoàn toàn trách nhiệm hợp đồng cho thuê.',
      'Bé A có quyền sở hữu (năng lực pháp luật), nhưng giao dịch thực hiện qua người đại diện.',
      'Mảnh đất bắt buộc chuyển giao lại cho nhà nước giữ đến khi bé A tròn mười tám tuổi.',
    ],
    correctIndex: 2,
    explanation_md:
      'Trẻ 4 tuổi đã có năng lực pháp luật dân sự nên hoàn toàn có quyền sở hữu tài sản được tặng cho (Điều 16 BLDS 2015), nhưng theo Điều 21 BLDS 2015 người chưa đủ 6 tuổi có giao dịch dân sự do người đại diện theo pháp luật xác lập, thực hiện.',
    distractor_notes_md:
      'A nhầm bé 4 tuổi chưa có NLPL; B nhầm sang tự mình có NLHV đầy đủ; D suy diễn vô căn cứ.',
    key_takeaway: 'Có quyền sở hữu (NLPL) != Tự mình ký giao dịch (NLHV); dưới 6 tuổi thực hiện qua NGƯỜI ĐẠI DIỆN.',
    source_citation: 'Bài 4 · PDF Đề 1 câu 4–6 & Điều 16, 21 BLDS 2015',
    citeKeys: ['BLDS2015-D16', 'BLDS2015-D21'],
  },

  {
    legacy_id: 'pldc-supp-b4-impl-01',
    kuSlug: 'bai-4-implementation',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Bốn hình thức thực hiện pháp luật được trình bày trong Bài 4 bao gồm những hình thức nào?',
    options: [
      'Tuân thủ pháp luật, chấp hành (thi hành) pháp luật, sử dụng pháp luật và áp dụng pháp luật.',
      'Lập pháp, hành pháp, tư pháp và kiểm sát thi hành bản án của Tòa án nhân dân.',
      'Giả định pháp luật, quy định hành vi, chế tài xử phạt và khắc phục hậu quả dân sự.',
      'Tuyên truyền quy tắc, cưỡng chế tài sản, giáo dục ý thức và đánh giá công vụ.',
    ],
    correctIndex: 0,
    explanation_md:
      'Bốn hình thức thực hiện pháp luật gồm: (1) Tuân thủ (kiềm chế không làm điều cấm), (2) Chấp hành/Thi hành (tích cực làm điều bắt buộc), (3) Sử dụng (thực hiện quyền), và (4) Áp dụng (cơ quan/người có thẩm quyền tổ chức thực hiện).',
    distractor_notes_md:
      'B là quyền lực bộ máy; C là cấu trúc quy phạm; D là phương pháp và chức năng.',
    key_takeaway: '4 hình thức thực hiện PL: Tuân thủ – Chấp hành (Thi hành) – Sử dụng – Áp dụng.',
    source_citation: 'Bài 4 · Đề luyện 2026 câu 26 & PDF Đề 3 câu 1',
    citeKeys: [],
  },

  // ==================== BÀI 5 ====================
  {
    legacy_id: 'pldc-supp-b5-awr-01',
    kuSlug: 'bai-5-awareness',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Xét về cấu trúc nội tại theo tài liệu Bài 5, ý thức pháp luật bao gồm hai bộ phận cơ bản nào?',
    options: [
      'Tâm lý pháp luật và hệ tư tưởng pháp luật.',
      'Văn bản quy phạm pháp luật và án lệ được công bố.',
      'Mặt khách quan bên ngoài và khách thể của hành vi.',
      'Chủ thể ban hành quy định và cơ quan thi hành án.',
    ],
    correctIndex: 0,
    explanation_md:
      'Theo LMS mục 5.1 & slide 5.1, ý thức pháp luật gồm hai bộ phận: tâm lý pháp luật (cảm xúc, thói quen, niềm tin, thái độ hình thành từ trải nghiệm) và hệ tư tưởng pháp luật (hệ thống quan điểm, học thuyết lý luận về pháp luật).',
    distractor_notes_md:
      'B là nguồn pháp luật; C là cấu thành vi phạm; D là thiết chế nhà nước.',
    key_takeaway: 'Cấu trúc ý thức pháp luật = Tâm lý pháp luật (tình cảm, thói quen) + Hệ tư tưởng pháp luật (quan điểm, học thuyết).',
    source_citation: 'Bài 5 · LMS mục 5.1 & Slide 5.1',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b5-awr-02',
    kuSlug: 'bai-5-awareness',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Sau nhiều lần chứng kiến tòa án xét xử công bằng và minh bạch, người dân khu phố hình thành niềm tin tích cực và sự tin cậy tự nhiên vào pháp luật. Biểu hiện này thuộc bộ phận nào của ý thức pháp luật?',
    options: [
      'Hệ tư tưởng pháp luật mang tính lý luận hàn lâm.',
      'Tâm lý pháp luật.',
      'Chế tài hành chính địa phương.',
      'Năng lực hành vi dân sự đầy đủ.',
    ],
    correctIndex: 1,
    explanation_md:
      'Tâm lý pháp luật thể hiện qua cảm xúc, thói quen, tâm trạng, niềm tin và thái độ hình thành tự phát qua trải nghiệm đời sống pháp lý hàng ngày.',
    distractor_notes_md:
      'A mang tính hệ thống lý luận/học thuyết; C và D thuộc phạm trù khác.',
    key_takeaway: 'Niềm tin, cảm xúc, thói quen từ trải nghiệm -> Tâm lý pháp luật; Học thuyết, quan điểm hệ thống -> Hệ tư tưởng PL.',
    source_citation: 'Bài 5 · Mục 5.1: Ý thức pháp luật và hai bộ phận',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b5-awr-03',
    kuSlug: 'bai-5-awareness',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Các chuyên gia luật học xây dựng bản kiến nghị hoàn thiện khái niệm về trách nhiệm bồi thường thiệt hại dựa trên nghiên cứu so sánh có hệ thống. Kết quả nghiên cứu mang tính khái quát lý luận này phản ánh chủ yếu bộ phận nào?',
    options: [
      'Tâm lý pháp luật tự phát.',
      'Hệ tư tưởng pháp luật.',
      'Hành vi tuân thủ thụ động.',
      'Thói quen sinh hoạt cộng đồng.',
    ],
    correctIndex: 1,
    explanation_md:
      'Hệ tư tưởng pháp luật là bộ phận thể hiện qua các quan điểm, học thuyết, khái niệm và tri thức khoa học pháp lý mang tính hệ thống do các nhà tư tưởng, luật gia, lực lượng chính trị – xã hội xây dựng.',
    distractor_notes_md:
      'A, D là tầng tâm lý tự phát từ đời sống; C là hình thức thực hiện pháp luật.',
    key_takeaway: 'Học thuyết, khái niệm, quan điểm lý luận có hệ thống = Hệ tư tưởng pháp luật.',
    source_citation: 'Bài 5 · LMS 5.1 & Slide 5.1',
    citeKeys: [],
  },

  {
    legacy_id: 'pldc-supp-b5-fb-01',
    kuSlug: 'bai-5-feedback',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Trong quá trình xây dựng pháp luật, ý thức pháp luật đóng vai trò tác động như thế nào?',
    options: [
      'Phản ánh nhu cầu điều chỉnh của xã hội, đánh giá quy định hiện hành và đề xuất sửa đổi.',
      'Thay thế quy trình bỏ phiếu thông qua luật của các đại biểu Quốc hội tại nghị trường.',
      'Tự động hủy bỏ các điều khoản của Hiến pháp mà không cần văn bản sửa đổi chính thức.',
      'Cản trở việc áp dụng các quy tắc kỹ thuật mới trong quản lý giao thông đường bộ.',
    ],
    correctIndex: 0,
    explanation_md:
      'Ý thức pháp luật là tiền đề tư tưởng cho lập pháp: giúp nhận diện nhu cầu xã hội, đánh giá tính hợp lý/khả thi của quy định đang có hiệu lực và đề xuất phương án bổ sung, sửa đổi.',
    distractor_notes_md:
      'B và C sai quy trình lập hiến – lập pháp; D đi ngược tác động tích cực.',
    key_takeaway: 'Ý thức PL -> Xây dựng PL (nhu cầu + đánh giá + đề xuất sửa đổi).',
    source_citation: 'Bài 5 · LMS 5.1 & Bài đọc 1 mục 5.3',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b5-fb-02',
    kuSlug: 'bai-5-feedback',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Ở chiều ngược lại, pháp luật tác động trở lại làm nâng cao ý thức pháp luật của người dân thông qua những con đường nào?',
    options: [
      'Công bố chuẩn mực rõ ràng, tuyên truyền phổ biến pháp luật và trải nghiệm thực thi công minh.',
      'Giữ bí mật nội dung các văn bản xử phạt hành chính để người dân tự tìm hiểu ngẫu nhiên.',
      'Chấm dứt mọi hoạt động phổ biến kiến thức pháp luật trong hệ thống trường học phổ thông.',
      'Áp dụng chế tài hoàn toàn ngẫu nhiên không dựa trên chuẩn mực hành vi đã công bố.',
    ],
    correctIndex: 0,
    explanation_md:
      'Pháp luật củng cố và nâng cao ý thức pháp luật nhờ chuẩn mực rõ ràng công khai, giáo dục phổ biến pháp luật và thực tiễn áp dụng nhất quán, công bằng.',
    distractor_notes_md:
      'B, C, D làm suy giảm niềm tin và ý thức pháp luật.',
    key_takeaway: 'Pháp luật -> Ý thức PL (Chuẩn mực công bố + Phổ biến + Thực thi công minh).',
    source_citation: 'Bài 5 · Mục 5.2 (PLĐC)',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b5-fb-03',
    kuSlug: 'bai-5-feedback',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Sau một thời gian quy định bắt buộc nhường đường cho người đi bộ tại vạch kẻ đường được phổ biến rộng rãi và xử phạt nghiêm minh qua hệ thống camera, thói quen dừng xe đúng vạch của người dân trở nên phổ biến. Quá trình này minh họa điều gì?',
    options: [
      'Pháp luật thực tiễn công minh đã tác động ngược lại, củng cố thói quen trong ý thức pháp luật.',
      'Ý thức pháp luật chỉ có thể hình thành hoàn toàn tự phát mà không cần vai trò của pháp luật.',
      'Các văn bản cá biệt đã thay thế toàn bộ giá trị giáo dục của luật giao thông đường bộ.',
      'Người tham gia giao thông chỉ thay đổi hành vi khi chưa từng biết đến quy tắc chuẩn mực nào.',
    ],
    correctIndex: 0,
    explanation_md:
      'Bài đọc mục 5.3 về giao thông minh họa chiều tác động ngược lại của pháp luật vào ý thức: từ chuẩn mực được công bố + thực thi nghiêm -> thay đổi nhận thức -> dần trở thành thói quen và thái độ tự giác.',
    distractor_notes_md:
      'B phủ nhận chiều tác động của pháp luật; C và D hiểu sai nội dung ví dụ.',
    key_takeaway: 'Quy định rõ + Thực thi nhất quán tạo nên thói quen tích cực trong ý thức pháp luật.',
    source_citation: 'Bài 5 · Bài đọc 5.3 về ý thức giao thông (PLĐC)',
    citeKeys: [],
  },

  {
    legacy_id: 'pldc-supp-b5-cul-01',
    kuSlug: 'bai-5-culture',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Điểm mở rộng quan trọng giúp phân biệt "văn hóa pháp luật" với "ý thức pháp luật" là gì?',
    options: [
      'Văn hóa pháp luật không chỉ gồm nhận thức, thái độ mà còn là hành xử thực tế và giá trị thực hành.',
      'Văn hóa pháp luật chỉ xét riêng các học thuyết triết học trừu tượng của giới nghiên cứu.',
      'Ý thức pháp luật chỉ tồn tại ở các thẩm phán, còn văn hóa pháp luật chỉ dành cho học sinh.',
      'Hai khái niệm có nội hàm thu gọn hẹp như nhau, chỉ khác tên gọi theo từng văn bản hành chính.',
    ],
    correctIndex: 0,
    explanation_md:
      'Ý thức pháp luật tập trung vào mặt tinh thần (nhận thức, thái độ, đánh giá); văn hóa pháp luật rộng hơn, phản ánh chất lượng các giá trị pháp lý được chuyển hóa thành thói quen hành xử và thực hành tuân thủ trong thực tế.',
    distractor_notes_md:
      'B thu hẹp văn hóa pháp luật vào lý thuyết suông; C, D sai về phạm vi chủ thể và nội hàm.',
    key_takeaway: 'Ý thức PL = Nhận thức, thái độ; Văn hóa PL = Nhận thức + GIÁ TRỊ THỰC HÀNH & CÁCH HÀNH XỬ thực tế.',
    source_citation: 'Bài 5 · LMS mục 5.1 & Slide 5.1',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b5-cul-02',
    kuSlug: 'bai-5-culture',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Một sinh viên rất nắm vững luật giao thông (biết rõ vượt đèn đỏ bị phạt bao nhiêu tiền), nhưng vẫn thường xuyên vượt đèn đỏ khi đường vắng và không ai giám sát. Đánh giá nào sau đây chính xác nhất?',
    options: [
      'Sinh viên này có tri thức pháp luật tốt nhưng văn hóa pháp luật thực hành còn hạn chế.',
      'Sinh viên này chắc chắn không có bất kỳ năng lực hành vi dân sự nào theo quy định.',
      'Hành vi này chứng tỏ văn hóa pháp luật chỉ phụ thuộc duy nhất vào mức độ ghi nhớ điều luật.',
      'Trường hợp này là ví dụ tiêu biểu về văn hóa pháp luật cá nhân phát triển ở mức cao.',
    ],
    correctIndex: 0,
    explanation_md:
      'Văn hóa pháp luật đòi hỏi sự kết hợp giữa hiểu biết đúng, thái độ tôn trọng và thực hành hành xử phù hợp pháp luật. Biết luật mà vẫn cố tình vi phạm là biểu hiện thiếu văn hóa pháp luật thực hành.',
    distractor_notes_md:
      'B gán sai năng lực hành vi; C đánh đồng ghi nhớ điều luật với văn hóa pháp luật; D đánh giá ngược thực chất.',
    key_takeaway: 'Hiểu biết luật nhưng không tôn trọng thực hành -> Chưa có văn hóa pháp luật thực chất.',
    source_citation: 'Bài 5 · Mục 5.3: Văn hóa pháp luật và các cấp độ',
    citeKeys: [],
  },

  {
    legacy_id: 'pldc-supp-b5-vio-01',
    kuSlug: 'bai-5-violation',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Theo lý luận Bài 5, một sự việc bị xác định là "vi phạm pháp luật" khi hội tụ đủ bốn dấu hiệu nào sau đây?',
    options: [
      'Hành vi xác định; tính trái pháp luật; có lỗi của chủ thể; chủ thể có năng lực trách nhiệm pháp lý.',
      'Ý nghĩ trong đầu; gây bức xúc dư luận; có nhân chứng chứng kiến; thiệt hại tài sản lớn.',
      'Hành động ngoài ý muốn; có động cơ cá nhân; thuộc thành viên hội nghề nghiệp; bị nhắc nhở.',
      'Vi phạm quy ước dòng họ; chưa thành niên; có thiệt hại tinh thần; bị truyền thông đưa tin.',
    ],
    correctIndex: 0,
    explanation_md:
      'Bốn dấu hiệu bắt buộc của vi phạm pháp luật gồm: (1) Là hành vi xác định biểu hiện ra bên ngoài (hành động hoặc không hành động); (2) Trái pháp luật; (3) Có lỗi; (4) Do chủ thể có năng lực trách nhiệm pháp lý thực hiện.',
    distractor_notes_md:
      'B nhầm ý nghĩ chưa thành hành vi và bức xúc dư luận; C thiếu tính trái PL và lỗi; D nhầm quy ước xã hội.',
    key_takeaway: '4 dấu hiệu VPPL: Hành vi xác định + Trái PL + Có lỗi + Chủ thể có NLTNPL.',
    source_citation: 'Bài 5 · LMS 5.1 & Slide 5.2',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b5-vio-02',
    kuSlug: 'bai-5-violation',
    cognitive_level: 'understand',
    difficulty: 'medium',
    stem_md: 'Vì sao ý định phạm pháp mới chỉ dừng ở suy nghĩ trong đầu, chưa bộc lộ thành hành động hay việc không hành động cụ thể ra thế giới khách quan lại CHƯA bị coi là vi phạm pháp luật?',
    options: [
      'Vì pháp luật chỉ điều chỉnh và đánh giá hành vi thực tế, không trừng phạt thuần túy suy nghĩ nội tâm.',
      'Vì ý định trong đầu luôn là lỗi vô ý nên không thể xác định mức độ nguy hiểm cho xã hội.',
      'Vì các cơ quan điều tra không có quyền xem xét bất kỳ diễn biến tâm lý chủ quan nào.',
      'Vì mọi suy nghĩ cá nhân luôn phù hợp với tinh thần của Hiến pháp và pháp luật hiện hành.',
    ],
    correctIndex: 0,
    explanation_md:
      'Dấu hiệu đầu tiên của vi phạm pháp luật là "hành vi xác định biểu hiện ra bên ngoài". Suy nghĩ đơn thuần chưa biến thành hành động (hoặc không hành động trái nghĩa vụ) thì chưa đáp ứng điều kiện hành vi.',
    distractor_notes_md:
      'B nhầm suy nghĩ với lỗi vô ý; C sai vì khi ĐÃ CÓ hành vi, cơ quan tiến hành tố tụng vẫn xét lỗi trong mặt chủ quan; D không đúng bản chất.',
    key_takeaway: 'Không có hành vi biểu hiện ra ngoài -> Không có vi phạm pháp luật (dù có ý định trong đầu).',
    source_citation: 'Bài 5 · Mục 5.4: Dấu hiệu nhận diện VPPL',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b5-vio-03',
    kuSlug: 'bai-5-violation',
    cognitive_level: 'understand',
    difficulty: 'medium',
    stem_md: 'Một hành vi có gây thiệt hại thực tế cho xã hội nhưng chủ thể thực hiện ở độ tuổi hoặc tình trạng tâm thần chưa có năng lực trách nhiệm pháp lý thì có phải vi phạm pháp luật không?',
    options: [
      'Có, chỉ cần nhìn thấy thiệt hại vật chất thực tế là đủ kết luận ngay vi phạm pháp luật.',
      'Không, vì thiếu dấu hiệu bắt buộc là chủ thể có năng lực trách nhiệm pháp lý.',
      'Có, nếu giá trị tài sản thiệt hại vượt quá mức tối thiểu được quy định trong luật dân sự.',
      'Không, chỉ vì mọi thiệt hại trong đời sống đều được giải quyết bằng đạo đức cá nhân.',
    ],
    correctIndex: 1,
    explanation_md:
      'Một sự kiện muốn cấu thành vi phạm pháp luật phải đủ cả 4 dấu hiệu. Khi thiếu chủ thể có năng lực trách nhiệm pháp lý (chẳng hạn trẻ nhỏ dưới tuổi luật định hoặc người mất khả năng nhận thức, điều khiển hành vi), hành vi đó không cấu thành vi phạm pháp luật.',
    distractor_notes_md:
      'A và C bỏ qua dấu hiệu năng lực chủ thể; D giải thích sai nguyên nhân.',
    key_takeaway: 'Phải đủ CẢ 4 dấu hiệu: thiếu NLTNPL hoặc thiếu lỗi thì KHÔNG phải VPPL.',
    source_citation: 'Bài 5 · LMS 5.1 & Slide 5.2',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b5-vio-04',
    kuSlug: 'bai-5-violation',
    cognitive_level: 'apply',
    difficulty: 'hard',
    stem_md: 'Bức xúc vì bị nhắc nhở, P ngồi ở nhà suy nghĩ rất kỹ phương án làm giả giấy tờ công ty nhưng sau đó tự dừng lại, chưa hề chuẩn bị công cụ, chưa liên hệ ai và không làm bất kỳ động tác gì ra bên ngoài. Theo Bài 5, hành vi của P là gì?',
    options: [
      'Đã cấu thành vi phạm pháp luật hình sự ở mức độ lỗi cố ý trực tiếp.',
      'Đã cấu thành vi phạm hành chính do có động cơ tư lợi trong tâm lý cá nhân.',
      'Chưa phải là vi phạm pháp luật vì chưa bộc lộ thành hành vi xác định ra bên ngoài.',
      'Phải chịu trách nhiệm kỷ luật tương đương hành vi hoàn thành làm giả tài liệu.',
    ],
    correctIndex: 2,
    explanation_md:
      'P mới dừng lại ở suy nghĩ nội tâm, chưa hề thực hiện hành vi bộc lộ ra thế giới khách quan nên thiếu dấu hiệu đầu tiên ("hành vi xác định") của vi phạm pháp luật.',
    distractor_notes_md:
      'A, B, D gán trách nhiệm pháp lý khi không tồn tại hành vi khách quan.',
    key_takeaway: 'Mới chỉ nghĩ rồi dừng, chưa biểu hiện hành vi ra ngoài -> Chưa có vi phạm pháp luật.',
    source_citation: 'Bài 5 · Mục 5.4 (PLĐC)',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b5-vio-05',
    kuSlug: 'bai-5-violation',
    cognitive_level: 'apply',
    difficulty: 'hard',
    stem_md: 'Lốc xoáy bất ngờ quật ngã cây cổ thụ đúng lúc anh T đang lái xe cẩn thận đúng làn, đúng tốc độ và làm hỏng một xe máy đỗ bên đường do cây đè trúng. Anh T có vi phạm pháp luật về tai nạn giao thông không?',
    options: [
      'Có, vì hậu quả tài sản bị hư hỏng có liên quan gián tiếp đến thời điểm anh T đi qua.',
      'Không, vì đây là sự kiện bất khả kháng khách quan, anh T không có hành vi trái PL và không có lỗi.',
      'Có, vì chủ thể là người đủ 18 tuổi có năng lực hành vi thì mặc nhiên luôn có lỗi.',
      'Có, vì mọi thiệt hại giao thông luôn cấu thành vi phạm hành chính của người điều khiển xe.',
    ],
    correctIndex: 1,
    explanation_md:
      'Thiệt hại do thiên tai bất khả kháng gây ra khi người lái xe hoàn toàn tuân thủ quy tắc (không có hành vi trái pháp luật và không có lỗi) không thỏa mãn các dấu hiệu của vi phạm pháp luật.',
    distractor_notes_md:
      'A nhầm sự có mặt thời điểm với hành vi trái PL/nhân quả; C đồng nhất có năng lực với có lỗi.',
    key_takeaway: 'Có thiệt hại không có nghĩa là đương nhiên vi phạm: vẫn phải xét Hành vi trái PL + Lỗi.',
    source_citation: 'Bài 5 · Mục 5.4: Dấu hiệu nhận diện VPPL',
    citeKeys: [],
  },

  {
    legacy_id: 'pldc-supp-b5-elem-01',
    kuSlug: 'bai-5-elements',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Bốn yếu tố cấu thành của một vi phạm pháp luật bao gồm những thành tố nào?',
    options: [
      'Mặt khách quan, mặt chủ quan, chủ thể và khách thể của vi phạm pháp luật.',
      'Giả định, quy định, chế tài và cơ quan có thẩm quyền thi hành bản án.',
      'Tâm lý pháp luật, hệ tư tưởng pháp luật, văn hóa cá nhân và thói quen xã hội.',
      'Quyền lợi dân sự, nghĩa vụ hợp đồng, điều ước quốc tế và tập quán địa phương.',
    ],
    correctIndex: 0,
    explanation_md:
      'Cấu thành vi phạm pháp luật gồm 4 yếu tố: Mặt khách quan (biểu hiện bên ngoài), Mặt chủ quan (lỗi, động cơ, mục đích), Chủ thể (cá nhân/tổ chức có NLTNPL) và Khách thể (quan hệ xã hội được PL bảo vệ bị xâm hại).',
    distractor_notes_md:
      'B là cấu trúc quy phạm + áp dụng; C là cấu trúc ý thức/văn hóa PL; D là nguồn và nội dung QHPL.',
    key_takeaway: '4 yếu tố cấu thành VPPL: Chủ thể – Khách thể – Mặt khách quan – Mặt chủ quan.',
    source_citation: 'Bài 5 · LMS 5.1 & Slide 5.2',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b5-elem-02',
    kuSlug: 'bai-5-elements',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Trong "mặt chủ quan" của vi phạm pháp luật, hai khái niệm "động cơ" và "mục đích" phân biệt với nhau như thế nào?',
    options: [
      'Động cơ trả lời câu hỏi "vì sao hành động"; mục đích trả lời câu hỏi "muốn đạt kết quả gì".',
      'Động cơ là công cụ gây thiệt hại vật chất; mục đích là thời gian địa điểm thực hiện hành vi.',
      'Động cơ là quan hệ xã hội bị xâm phạm; mục đích là độ tuổi của chủ thể gây thiệt hại.',
      'Động cơ chỉ có trong vi phạm hành chính; mục đích chỉ xuất hiện trong quan hệ dân sự.',
    ],
    correctIndex: 0,
    explanation_md:
      'Trong mặt chủ quan: Lỗi là yếu tố bắt buộc; còn động cơ (động lực thúc đẩy bên trong: vì sao làm?) và mục đích (kết quả mong muốn đạt tới) được xét khi quy phạm đòi hỏi.',
    distractor_notes_md:
      'B nhầm với dấu hiệu mặt khách quan; C nhầm với khách thể và chủ thể; D giới hạn sai lĩnh vực.',
    key_takeaway: 'Động cơ = VÌ SAO làm · Mục đích = Đạt KẾT QUẢ GÌ · Thời gian/Địa điểm/Công cụ = MẶT KHÁCH QUAN.',
    source_citation: 'Bài 5 · Mục 5.5: Bốn yếu tố cấu thành vi phạm',
    citeKeys: [],
  },

  {
    legacy_id: 'pldc-supp-b5-flt-01',
    kuSlug: 'bai-5-fault',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Khung phân tích các hình thức lỗi đối với cá nhân trong Bài 5 và Điều 10–11 BLHS chia làm bốn loại nào?',
    options: [
      'Cố ý trực tiếp, cố ý gián tiếp, vô ý vì quá tự tin và vô ý do cẩu thả.',
      'Cố ý toàn phần, cố ý bán phần, vô ý ngẫu nhiên và sự kiện bất khả kháng.',
      'Lỗi hành chính, lỗi kỷ luật lao động, lỗi đạo đức và lỗi tập quán vùng miền.',
      'Lỗi khách quan, lỗi chủ quan hoàn toàn, lỗi tổ chức và lỗi bất cẩn nhẹ.',
    ],
    correctIndex: 0,
    explanation_md:
      'Trong lý luận Bài 5 (đối chiếu Điều 10–11 BLHS 2015), lỗi gồm hai nhóm lớn (Cố ý và Vô ý) với 4 hình thức cụ thể: cố ý trực tiếp, cố ý gián tiếp, vô ý vì quá tự tin và vô ý do cẩu thả.',
    distractor_notes_md:
      'B, C, D không phải tên gọi chuẩn bốn hình thức lỗi trong hệ thống pháp luật.',
    key_takeaway: '4 hình thức lỗi: Cố ý trực tiếp – Cố ý gián tiếp – Vô ý quá tự tin – Vô ý cẩu thả.',
    source_citation: 'Bài 5 · Slide 5.2 & Điều 10 BLHS 2015',
    citeKeys: ['BLHS2015-D10'],
  },
  {
    legacy_id: 'pldc-supp-b5-flt-02',
    kuSlug: 'bai-5-fault',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Đặc điểm tâm lý nào giúp phân biệt rạch ròi giữa lỗi "cố ý gián tiếp" và lỗi "vô ý vì quá tự tin"?',
    options: [
      'Cả hai đều thấy trước hậu quả có thể xảy ra: cố ý gián tiếp "để mặc", còn quá tự tin "tin rằng ngăn được".',
      'Cố ý gián tiếp không thấy trước hậu quả, còn vô ý quá tự tin mong muốn hậu quả phải xảy ra.',
      'Cố ý gián tiếp chỉ xảy ra do quên nghĩa vụ, còn vô ý quá tự tin không có hành vi khách quan.',
      'Vô ý vì quá tự tin mang tính chất mong muốn hậu quả xảy ra bằng mọi giá hơn cố ý trực tiếp.',
    ],
    correctIndex: 0,
    explanation_md:
      'Cặp dễ nhầm nhất Bài 5: Cả cố ý gián tiếp và vô ý vì quá tự tin đều "thấy trước khả năng xảy ra hậu quả". Tuy nhiên người cố ý gián tiếp có thái độ "tuy không mong muốn nhưng có ý thức ĐỂ MẶC hậu quả xảy ra", còn người vô ý quá tự tin "TIN RẰNG hậu quả không xảy ra hoặc có thể ngăn ngừa được".',
    distractor_notes_md:
      'B mô tả sai chiều hoàn toàn ("không thấy trước" thuộc vô ý do cẩu thả); C, D sai khái niệm.',
    key_takeaway: 'Thấy trước + ĐỂ MẶC = Cố ý gián tiếp | Thấy trước + TIN MÌNH NGĂN ĐƯỢC = Vô ý quá tự tin.',
    source_citation: 'Bài 5 · Mục 5.6: Cố ý và vô ý (Slide 5.2)',
    citeKeys: ['BLHS2015-D10'],
  },

  {
    legacy_id: 'pldc-supp-b5-cls-01',
    kuSlug: 'bai-5-classes',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Bốn nhóm phân loại vi phạm pháp luật phổ biến theo quan hệ xã hội bị xâm phạm trong Bài 5 là gì?',
    options: [
      'Vi phạm hình sự, vi phạm hành chính, vi phạm dân sự và vi phạm kỷ luật.',
      'Vi phạm hiến định, vi phạm tập quán, vi phạm điều ước và vi phạm lẽ công bằng.',
      'Vi phạm lỗi nhẹ, vi phạm trung bình, vi phạm nghiêm trọng và vi phạm đặc biệt.',
      'Vi phạm cấp xã, vi phạm cấp tỉnh, vi phạm trung ương và vi phạm quốc tế.',
    ],
    correctIndex: 0,
    explanation_md:
      'Căn cứ tính chất và quan hệ xã hội bị xâm hại, vi phạm pháp luật gồm 4 loại chính: hình sự (tội phạm), hành chính (trật tự quản lý nhà nước), dân sự (quan hệ tài sản, nhân thân dân sự) và kỷ luật (kỷ luật công vụ/lao động nội bộ).',
    distractor_notes_md:
      'B nhầm sang nguồn pháp luật; C là mức độ lỗi/hậu quả; D chia sai theo cấp địa lý.',
    key_takeaway: '4 loại VPPL: Hình sự – Hành chính – Dân sự – Kỷ luật.',
    source_citation: 'Bài 5 · LMS 5.1 & Slide 5.2',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b5-cls-02',
    kuSlug: 'bai-5-classes',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Hành vi nào sau đây thuộc loại vi phạm kỷ luật?',
    options: [
      'Cán bộ, công chức tự ý bỏ trực nhiều ngày, vi phạm nội quy quy chế của cơ quan quản lý.',
      'Người đi xe máy rẽ phải không bật đèn tín hiệu tại nút giao thông đường bộ công cộng.',
      'Bên thuê nhà chậm thanh toán tiền thuê theo thỏa thuận đã ký trong hợp đồng dân sự.',
      'Cá nhân thực hiện hành vi cướp giật tài sản có dấu hiệu cấu thành tội phạm hình sự.',
    ],
    correctIndex: 0,
    explanation_md:
      'Vi phạm kỷ luật là hành vi có lỗi trái với nội quy, quy chế, kỷ luật lao động/công vụ trong nội bộ cơ quan, đơn vị, trường học hoặc doanh nghiệp.',
    distractor_notes_md:
      'B là vi phạm hành chính; C là vi phạm dân sự; D là vi phạm hình sự.',
    key_takeaway: 'Vi phạm nội quy cơ quan, trường học, kỷ luật công vụ/lao động = Vi phạm kỷ luật.',
    source_citation: 'Bài 5 · Mục 5.7 (PLĐC)',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b5-cls-03',
    kuSlug: 'bai-5-classes',
    cognitive_level: 'apply',
    difficulty: 'hard',
    stem_md: 'Anh D vượt đèn đỏ gây tai nạn nhẹ làm vỡ kính chiếu hậu xe của chị E (chưa đến mức truy cứu hình sự). Ngoài quyết định xử phạt hành chính của Cảnh sát giao thông, chị E yêu cầu anh D bồi thường chi phí sửa kính. Kết luận nào đúng?',
    options: [
      'Anh D không phải bồi thường dân sự vì đã bị Cảnh sát giao thông xử phạt tiền hành chính.',
      'Chỉ khi có bản án hình sự của Tòa án thì mới được quyền đặt vấn đề bồi thường thiệt hại.',
      'Một sự việc có thể phát sinh đồng thời trách nhiệm hành chính và trách nhiệm dân sự riêng biệt.',
      'Chị E phải tự nộp tiền cho ngân sách thay thế thì mới nhận lại được tiền bồi thường sửa xe.',
    ],
    correctIndex: 2,
    explanation_md:
      'Theo Bài 5, một hành vi thực tế có thể xâm hại nhiều quan hệ khác nhau theo các căn cứ luật khác nhau: xử phạt hành chính vì vi phạm quy tắc giao thông công và bồi thường dân sự vì làm hư hại tài sản của cá nhân khác là hai hệ quả pháp lý song song, không loại trừ nhau.',
    distractor_notes_md:
      'A nhầm nguyên tắc không phạt hành chính 2 lần với trách nhiệm dân sự bồi thường; B thu hẹp sai căn cứ dân sự.',
    key_takeaway: 'Bị xử phạt hành chính/hình sự KHÔNG miễn nghĩa vụ bồi thường thiệt hại dân sự.',
    source_citation: 'Bài 5 · Mục 5.7: Phân loại vi phạm theo quan hệ bị xâm phạm',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b5-cls-04',
    kuSlug: 'bai-5-classes',
    cognitive_level: 'apply',
    difficulty: 'medium',
    stem_md: 'Công ty X chậm giao lô hàng quá thời hạn 30 ngày so với hợp đồng thương mại đã ký, gây thiệt hại tiến độ cho đối tác Y. Hành vi này thuộc loại vi phạm nào là chủ yếu?',
    options: [
      'Vi phạm hình sự.',
      'Vi phạm dân sự (vi phạm nghĩa vụ hợp đồng).',
      'Vi phạm hành chính về an ninh trật tự.',
      'Vi phạm kỷ luật nội bộ của cơ quan hành chính nhà nước.',
    ],
    correctIndex: 1,
    explanation_md:
      'Việc không thực hiện đúng nghĩa vụ về thời hạn trong hợp đồng bình đẳng giữa các bên là dạng điển hình của vi phạm dân sự (dân sự – kinh tế theo nghĩa rộng lý luận đại cương).',
    distractor_notes_md:
      'A chỉ đặt ra nếu có dấu hiệu gian dối cấu thành tội phạm; C và D sai quan hệ quản lý công hoặc nội bộ.',
    key_takeaway: 'Tranh chấp/vi phạm nghĩa vụ hợp đồng bình đẳng -> Vi phạm dân sự.',
    source_citation: 'Bài 5 · Mục 5.7 (PLĐC)',
    citeKeys: [],
  },
  {
    legacy_id: 'pldc-supp-b5-cls-05',
    kuSlug: 'bai-5-classes',
    cognitive_level: 'understand',
    difficulty: 'medium',
    stem_md: 'Điểm khác biệt cơ bản để tách biệt "vi phạm hành chính" với "vi phạm hình sự" khi phân tích một vụ việc thực tế là gì?',
    options: [
      'Vi phạm hình sự là tội phạm theo luật hình sự với mức độ nguy hiểm cao hơn vi phạm hành chính.',
      'Vi phạm hành chính luôn do Tòa án nhân dân tối cao xét xử sơ thẩm bằng bản án công khai.',
      'Vi phạm hình sự chỉ xử phạt bằng cảnh cáo hoặc thu hồi giấy phép kinh doanh của cá nhân.',
      'Vi phạm hành chính không bao giờ phát sinh khi chủ thể xâm phạm trật tự quản lý nhà nước.',
    ],
    correctIndex: 0,
    explanation_md:
      'Cả hai đều có thể liên quan đến trật tự công, nhưng vi phạm hình sự đạt tới mức độ nguy hiểm đáng kể cho xã hội và được Bộ luật Hình sự quy định là tội phạm, chịu hình phạt do Tòa án quyết định; còn vi phạm hành chính có mức độ nguy hiểm thấp hơn, xâm phạm quy tắc quản lý nhà nước và chưa đến mức truy cứu hình sự.',
    distractor_notes_md:
      'B nhầm thẩm quyền Tòa án (thuộc hình sự) với cơ quan hành chính; C mô tả sai chế tài hình sự; D phủ nhận đối tượng của vi phạm hành chính.',
    key_takeaway: 'Vi phạm hình sự = tội phạm theo BLHS + mức độ nguy hiểm cao hơn + do Tòa án xét xử.',
    source_citation: 'Bài 5 · LMS 5.1 & Slide 5.2 (Mục 5.7)',
    citeKeys: [],
  },

  {
    legacy_id: 'pldc-supp-b5-liab-01',
    kuSlug: 'bai-5-liability',
    cognitive_level: 'remember',
    difficulty: 'easy',
    stem_md: 'Cách phân biệt đúng giữa "chế tài pháp luật" và "trách nhiệm pháp lý" theo phạm vi Bài 5 là gì?',
    options: [
      'Chế tài là phần quy định hậu quả trong quy phạm; trách nhiệm pháp lý đặt ra cho vụ việc cụ thể khi đủ căn cứ.',
      'Chế tài chỉ tồn tại trong luật dân sự; trách nhiệm pháp lý chỉ có trong vụ án hình sự nghiêm trọng.',
      'Hai khái niệm là một và luôn tự động thi hành ngay lập tức mà không cần cơ quan có thẩm quyền.',
      'Chế tài là văn bản xử phạt của Thủ tướng; trách nhiệm pháp lý là điều khoản hợp đồng dân sự.',
    ],
    correctIndex: 0,
    explanation_md:
      'Chế tài là bộ phận mang tính dự kiến trên mặt quy phạm pháp luật (tồn tại sẵn trong văn bản); còn trách nhiệm pháp lý chỉ phát sinh thực tế đối với chủ thể cụ thể khi có vi phạm và được chủ thể có thẩm quyền truy cứu theo trình tự luật định.',
    distractor_notes_md:
      'B sai phạm vi ngành luật; C đánh đồng khái niệm và bỏ qua hoạt động áp dụng; D nhầm chủ thể và khái niệm.',
    key_takeaway: 'Chế tài = dự liệu TRONG QUY PHẠM · Trách nhiệm pháp lý = hậu quả áp dụng CHO VỤ VIỆC CỤ THỂ.',
    source_citation: 'Bài 5 · LMS 5.1 & Slide 5.2 (Mục 5.8 PLĐC)',
    citeKeys: [],
  },
]
