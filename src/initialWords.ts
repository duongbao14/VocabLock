export type VocabItem = {
  id: string;
  word: string;
  meaning: string;
  detail: string;
  category: string;
  learned: boolean;
  createdAt: number;
  srsLevel: number; // 0: Mới/Quên, 1: 1 ngày, 2: 3 ngày, 3: 7 ngày, 4: 14 ngày, 5: 30 ngày
  nextReviewAt: number; // Timestamp (ms) cần ôn tập lại
};

export const SRS_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];

export const CATEGORIES = [
  "Cơ bản",
  "Công việc",
  "IELTS",
  "Công nghệ & Tài chính",
  "Từ của tôi",
];

// Chuẩn hóa dữ liệu cũ nếu người dùng đã lưu từ phiên bản trước
export function normalizeVocabItem(raw: any, fallbackIndex = 0): VocabItem {
  return {
    id: String(raw.id ?? `item_${Date.now()}_${fallbackIndex}`),
    word: String(raw.word ?? ""),
    meaning: String(raw.meaning ?? ""),
    detail: String(raw.detail ?? ""),
    category: String(raw.category ?? "Cơ bản"),
    learned: Boolean(raw.learned),
    createdAt: Number(raw.createdAt ?? fallbackIndex + 1),
    srsLevel: typeof raw.srsLevel === "number" ? raw.srsLevel : raw.learned ? 3 : 0,
    nextReviewAt:
      typeof raw.nextReviewAt === "number"
        ? raw.nextReviewAt
        : raw.learned
        ? Date.now() + 7 * 86400000
        : Date.now(),
  };
}

const RAW_VOCAB: [string, string, string, string][] = [
  // ==================== 1. CƠ BẢN (30 từ) ====================
  ["accurate", "chính xác", "(ex.) Please make sure the data is **accurate** before sending.", "Cơ bản"],
  ["adequate", "đầy đủ, tương xứng", "(ex.) The room is small, but **adequate** for one person.", "Cơ bản"],
  ["afford", "đủ khả năng chi trả", "(ex.) We cannot **afford** to waste any more time.", "Cơ bản"],
  ["anxious", "lo âu, bồn chồn", "(ex.) She felt **anxious** before her driving test.", "Cơ bản"],
  ["appreciate", "trân trọng, cảm kích", "(ex.) I really **appreciate** your help today.", "Cơ bản"],
  ["approach", "tiếp cận, phương pháp", "(ex.) We need a fresh **approach** to solve this.", "Cơ bản"],
  ["appropriate", "thích hợp, phù hợp", "(ex.) Jeans are not **appropriate** for a formal dinner.", "Cơ bản"],
  ["avoid", "tránh né", "(ex.) Try to **avoid** driving during rush hour.", "Cơ bản"],
  ["barrier", "rào cản", "(ex.) Language is no longer a **barrier** with modern apps.", "Cơ bản"],
  ["beneficial", "có lợi, hữu ích", "(ex.) Daily exercise is **beneficial** to your health.", "Cơ bản"],
  ["capable", "có khả năng, năng lực", "(ex.) He is **capable** of handling complex tasks.", "Cơ bản"],
  ["cautious", "thận trọng, cẩn thận", "(ex.) Be **cautious** when sharing personal details online.", "Cơ bản"],
  ["clarify", "làm rõ", "(ex.) Could you **clarify** your last point for me?", "Cơ bản"],
  ["commit", "cam kết, tận tụy", "(ex.) You must **commit** time to learn a new skill.", "Cơ bản"],
  ["compromise", "thỏa hiệp", "(ex.) Both sides agreed to **compromise** on the price.", "Cơ bản"],
  ["confident", "tự tin", "(ex.) Practice makes you feel more **confident** speaking.", "Cơ bản"],
  ["consequence", "hậu quả, kết quả", "(ex.) Every decision carries its own **consequence**.", "Cơ bản"],
  ["considerable", "đáng kể, lớn lao", "(ex.) They spent a **considerable** amount of money.", "Cơ bản"],
  ["convince", "thuyết phục", "(ex.) He managed to **convince** them to join.", "Cơ bản"],
  ["crucial", "cốt yếu, cực kỳ quan trọng", "(ex.) Timing is **crucial** in any business deal.", "Cơ bản"],
  ["curious", "tò mò, ham hiểu biết", "(ex.) Children are naturally **curious** about everything.", "Cơ bản"],
  ["delay", "trì hoãn", "(ex.) Bad weather caused a two-hour flight **delay**.", "Cơ bản"],
  ["demonstrate", "chứng minh, thể hiện", "(ex.) Let me **demonstrate** how this feature works.", "Cơ bản"],
  ["deserve", "xứng đáng", "(ex.) You **deserve** a break after working all week.", "Cơ bản"],
  ["determine", "xác định, quyết tâm", "(ex.) These test results will **determine** our next step.", "Cơ bản"],
  ["efficient", "hiệu quả, tiết kiệm sức", "(ex.) This new workflow is much more **efficient**.", "Cơ bản"],
  ["essential", "thiết yếu, cần thiết", "(ex.) Water is **essential** for all living things.", "Cơ bản"],
  ["gradually", "dần dần, từ từ", "(ex.) Her English improved **gradually** over six months.", "Cơ bản"],
  ["hesitate", "do dự, ngập ngừng", "(ex.) Do not **hesitate** to call if you need support.", "Cơ bản"],
  ["obstacle", "chướng ngại vật", "(ex.) Lack of funding was our biggest **obstacle**.", "Cơ bản"],

  // ==================== 2. CÔNG VIỆC (30 từ) ====================
  ["agenda", "chương trình nghị sự", "(ex.) What is the first item on today's **agenda**?", "Công việc"],
  ["allocate", "phân bổ", "(ex.) We should **allocate** more budget to marketing.", "Công việc"],
  ["approve", "phê duyệt, chấp thuận", "(ex.) The manager will **approve** the request today.", "Công việc"],
  ["authorize", "ủy quyền, cho phép", "(ex.) Only admins can **authorize** large transfers.", "Công việc"],
  ["collaborate", "hợp tác, cộng tác", "(ex.) Two teams will **collaborate** on this project.", "Công việc"],
  ["compensate", "đền bù, trả thù lao", "(ex.) The company will **compensate** staff for overtime.", "Công việc"],
  ["confidential", "bảo mật, tuyệt mật", "(ex.) All client records are strictly **confidential**.", "Công việc"],
  ["confirm", "xác nhận", "(ex.) Please reply to **confirm** your attendance.", "Công việc"],
  ["consensus", "sự đồng thuận", "(ex.) The board reached a **consensus** after two hours.", "Công việc"],
  ["consult", "tham khảo ý kiến, tư vấn", "(ex.) You should **consult** a lawyer before signing.", "Công việc"],
  ["contract", "hợp đồng", "(ex.) Read every clause in the **contract** carefully.", "Công việc"],
  ["coordinate", "điều phối, phối hợp", "(ex.) She will **coordinate** schedules for the whole team.", "Công việc"],
  ["deadline", "hạn chót", "(ex.) We are working hard to meet Friday's **deadline**.", "Công việc"],
  ["delegate", "giao phó, ủy thác", "(ex.) Good leaders know how to **delegate** tasks.", "Công việc"],
  ["evaluate", "đánh giá", "(ex.) We **evaluate** employee performance every quarter.", "Công việc"],
  ["execute", "thực thi, triển khai", "(ex.) A great idea means nothing if you cannot **execute**.", "Công việc"],
  ["feedback", "phản hồi, góp ý", "(ex.) Customer **feedback** helps us improve the product.", "Công việc"],
  ["implement", "áp dụng, thực hiện", "(ex.) We plan to **implement** the new policy next week.", "Công việc"],
  ["incentive", "động lực, ưu đãi", "(ex.) Bonuses act as a strong **incentive** for sales.", "Công việc"],
  ["invoice", "hóa đơn", "(ex.) Please send the **invoice** to our accounting team.", "Công việc"],
  ["mandatory", "bắt buộc", "(ex.) Wearing a helmet is **mandatory** on site.", "Công việc"],
  ["negotiate", "đàm phán, thương lượng", "(ex.) We need to **negotiate** better payment terms.", "Công việc"],
  ["objective", "mục tiêu", "(ex.) Our primary **objective** is to double revenue.", "Công việc"],
  ["postpone", "hoãn lại", "(ex.) Let's **postpone** the meeting until tomorrow morning.", "Công việc"],
  ["priority", "sự ưu tiên", "(ex.) Customer security is always our top **priority**.", "Công việc"],
  ["procedure", "quy trình, thủ tục", "(ex.) Follow the standard **procedure** for onboarding.", "Công việc"],
  ["proposal", "bản đề xuất", "(ex.) The client accepted our business **proposal**.", "Công việc"],
  ["recruit", "tuyển dụng", "(ex.) We are looking to **recruit** two more staff members.", "Công việc"],
  ["resolve", "giải quyết", "(ex.) Support aims to **resolve** tickets within an hour.", "Công việc"],
  ["verify", "xác minh, kiểm tra lại", "(ex.) Always **verify** the user's ID before approval.", "Công việc"],

  // ==================== 3. IELTS (30 từ) ====================
  ["abundant", "dồi dào, phong phú", "(ex.) Solar energy is **abundant** in tropical regions.", "IELTS"],
  ["accelerate", "thúc đẩy, tăng tốc", "(ex.) Technology continues to **accelerate** global trade.", "IELTS"],
  ["accumulate", "tích lũy", "(ex.) Dust can quickly **accumulate** inside cooling fans.", "IELTS"],
  ["advocate", "ủng hộ, tán thành", "(ex.) Many experts **advocate** stricter data privacy laws.", "IELTS"],
  ["ambiguous", "mơ hồ, đa nghĩa", "(ex.) His answer was **ambiguous** and confused everyone.", "IELTS"],
  ["comprehensive", "toàn diện, bao quát", "(ex.) The report offers a **comprehensive** market analysis.", "IELTS"],
  ["contradict", "mâu thuẫn, trái ngược", "(ex.) The new findings **contradict** earlier theories.", "IELTS"],
  ["deteriorate", "xấu đi, suy thoái", "(ex.) Air quality tends to **deteriorate** in winter.", "IELTS"],
  ["diminish", "giảm bớt, thu nhỏ", "(ex.) Nothing can **diminish** the value of hard work.", "IELTS"],
  ["diverse", "đa dạng", "(ex.) London is famous for its **diverse** population.", "IELTS"],
  ["eliminate", "loại bỏ", "(ex.) Automation helps **eliminate** repetitive human errors.", "IELTS"],
  ["emphasize", "nhấn mạnh", "(ex.) The speaker wanted to **emphasize** safety first.", "IELTS"],
  ["enhance", "nâng cao, cải thiện", "(ex.) Good lighting can **enhance** any workspace.", "IELTS"],
  ["fluctuate", "biến động, dao động", "(ex.) Currency exchange rates **fluctuate** every minute.", "IELTS"],
  ["fundamental", "nền tảng, cơ bản", "(ex.) Trust is a **fundamental** part of any partnership.", "IELTS"],
  ["inevitable", "không thể tránh khỏi", "(ex.) Change is an **inevitable** part of business growth.", "IELTS"],
  ["innovative", "đổi mới, sáng tạo", "(ex.) They launched an **innovative** payment solution.", "IELTS"],
  ["interpret", "diễn giải, hiểu theo", "(ex.) Data can be hard to **interpret** without context.", "IELTS"],
  ["mitigate", "giảm nhẹ, làm dịu", "(ex.) Insurance helps **mitigate** financial risks.", "IELTS"],
  ["phenomenon", "hiện tượng", "(ex.) Remote work became a global **phenomenon**.", "IELTS"],
  ["pragmatic", "thực tế, thực dụng", "(ex.) She took a **pragmatic** approach to the budget.", "IELTS"],
  ["predominant", "chiếm ưu thế, chủ yếu", "(ex.) English is the **predominant** language in aviation.", "IELTS"],
  ["profound", "sâu sắc, to lớn", "(ex.) AI has had a **profound** impact on software.", "IELTS"],
  ["reluctant", "miễn cưỡng, ngần ngại", "(ex.) Customers were **reluctant** to pay upfront.", "IELTS"],
  ["resilient", "kiên cường, bền bỉ", "(ex.) Small businesses proved remarkably **resilient**.", "IELTS"],
  ["scrutinize", "xem xét kỹ lưỡng", "(ex.) Auditors will **scrutinize** every financial record.", "IELTS"],
  ["substantial", "đáng kể, lớn", "(ex.) We noticed a **substantial** increase in traffic.", "IELTS"],
  ["sustainable", "bền vững", "(ex.) Companies must build **sustainable** growth models.", "IELTS"],
  ["trigger", "kích hoạt, gây ra", "(ex.) A single click can **trigger** the whole workflow.", "IELTS"],
  ["vulnerable", "dễ bị tổn thương", "(ex.) Outdated servers are **vulnerable** to attacks.", "IELTS"],

  // ==================== 4. CÔNG NGHỆ & TÀI CHÍNH (30 từ) ====================
  ["algorithm", "thuật toán", "(ex.) The search **algorithm** ranks relevant results first.", "Công nghệ & Tài chính"],
  ["asset", "tài sản", "(ex.) Skilled employees are a company's best **asset**.", "Công nghệ & Tài chính"],
  ["authenticate", "xác thực", "(ex.) Use Face ID to **authenticate** your login.", "Công nghệ & Tài chính"],
  ["automate", "tự động hóa", "(ex.) Scripts help **automate** daily backup tasks.", "Công nghệ & Tài chính"],
  ["bandwidth", "băng thông", "(ex.) Streaming 4K video requires high **bandwidth**.", "Công nghệ & Tài chính"],
  ["collateral", "tài sản thế chấp", "(ex.) The bank asked for property as **collateral**.", "Công nghệ & Tài chính"],
  ["compliance", "sự tuân thủ quy định", "(ex.) Legal **compliance** is vital for financial apps.", "Công nghệ & Tài chính"],
  ["currency", "tiền tệ", "(ex.) What **currency** is used for international transfers?", "Công nghệ & Tài chính"],
  ["default", "mặc định / vỡ nợ", "(ex.) Keep the **default** settings if you are unsure.", "Công nghệ & Tài chính"],
  ["deploy", "triển khai (lên server)", "(ex.) We will **deploy** the update tonight at midnight.", "Công nghệ & Tài chính"],
  ["depreciate", "mất giá, khấu hao", "(ex.) New cars **depreciate** quickly in the first year.", "Công nghệ & Tài chính"],
  ["encrypt", "mã hóa", "(ex.) Always **encrypt** sensitive user passwords.", "Công nghệ & Tài chính"],
  ["equity", "vốn chủ sở hữu, cổ phần", "(ex.) Founders gave up 10% **equity** for seed funding.", "Công nghệ & Tài chính"],
  ["installment", "trả góp, kỳ thanh toán", "(ex.) You can pay in twelve monthly **installment** plans.", "Công nghệ & Tài chính"],
  ["integrate", "tích hợp", "(ex.) We can **integrate** Telegram alerts into the server.", "Công nghệ & Tài chính"],
  ["interest", "lãi suất / sự quan tâm", "(ex.) Compare **interest** rates before taking a loan.", "Công nghệ & Tài chính"],
  ["latency", "độ trễ mạng", "(ex.) Low **latency** is essential for real-time chat.", "Công nghệ & Tài chính"],
  ["leverage", "đòn bẩy, tận dụng", "(ex.) Smart founders **leverage** automation to scale.", "Công nghệ & Tài chính"],
  ["liability", "khoản nợ, trách nhiệm", "(ex.) Unpaid taxes are a serious financial **liability**.", "Công nghệ & Tài chính"],
  ["liquidity", "tính thanh khoản", "(ex.) Cash reserves ensure strong **liquidity**.", "Công nghệ & Tài chính"],
  ["margin", "biên lợi nhuận / ký quỹ", "(ex.) High volume compensates for a low profit **margin**.", "Công nghệ & Tài chính"],
  ["notification", "thông báo", "(ex.) Enable push **notification** alerts for reminders.", "Công nghệ & Tài chính"],
  ["overdraft", "thấu chi", "(ex.) Avoid **overdraft** fees by tracking your balance.", "Công nghệ & Tài chính"],
  ["portfolio", "danh mục đầu tư / hồ sơ", "(ex.) Diversify your **portfolio** to reduce risk.", "Công nghệ & Tài chính"],
  ["protocol", "giao thức", "(ex.) HTTPS is a secure communication **protocol**.", "Công nghệ & Tài chính"],
  ["reimburse", "hoàn trả, bồi hoàn", "(ex.) The firm will **reimburse** your travel expenses.", "Công nghệ & Tài chính"],
  ["revenue", "doanh thu", "(ex.) Monthly **revenue** grew by twenty percent.", "Công nghệ & Tài chính"],
  ["scalable", "có thể mở rộng quy mô", "(ex.) Cloud hosting makes the app easily **scalable**.", "Công nghệ & Tài chính"],
  ["synchronize", "đồng bộ hóa", "(ex.) The app will **synchronize** data with the widget.", "Công nghệ & Tài chính"],
  ["transaction", "giao dịch", "(ex.) Every **transaction** is logged with a timestamp.", "Công nghệ & Tài chính"],
];

export const INITIAL_WORDS: VocabItem[] = RAW_VOCAB.map(
  ([word, meaning, detail, category], index) => ({
    id: `preset_${index + 1}`,
    word,
    meaning,
    detail,
    category,
    learned: false,
    createdAt: index + 1,
    srsLevel: 0,
    nextReviewAt: Date.now(),
  })
);