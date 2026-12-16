export type Language = "en" | "zh-CN";
export type Currency = "USD" | "CNY";

// Approximate planning rates, intentionally fixed and documented. 1 USD = ₹83 and
// 1 CNY = ₹11.50. Internal trip estimates remain INR.
export const INR_PER_CURRENCY: Record<Currency, number> = {
  USD: 83,
  CNY: 11.5,
};

export function convertFromInr(valueInr: number, currency: Currency): number {
  return valueInr / INR_PER_CURRENCY[currency];
}

export function formatMoney(
  valueInr: number,
  currency: Currency = "USD",
  language: Language = "en"
): string {
  return new Intl.NumberFormat(language === "zh-CN" ? "zh-CN" : "en-US", {
    style: "currency",
    currency,
    currencyDisplay: currency === "CNY" && language === "zh-CN" ? "symbol" : "code",
    maximumFractionDigits: 0,
  }).format(convertFromInr(valueInr, currency));
}

export function formatCompactMoney(
  valueInr: number,
  currency: Currency = "USD",
  language: Language = "en"
): string {
  return new Intl.NumberFormat(language === "zh-CN" ? "zh-CN" : "en-US", {
    style: "currency",
    currency,
    currencyDisplay: currency === "CNY" && language === "zh-CN" ? "symbol" : "code",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(convertFromInr(valueInr, currency));
}

export function localizeMoneyText(
  text: string,
  currency: Currency,
  language: Language
): string {
  return text
    .replace(/USD[\s\u00A0]*([\d,]+(?:\.\d+)?)/g, (_match, amount) => {
      const inr = Number(String(amount).replaceAll(",", "")) * INR_PER_CURRENCY.USD;
      return formatMoney(inr, currency, language);
    })
    .replace(/₹([\d,]+)(?:[–-]₹?([\d,]+))?/g, (_match, first, second) => {
      const from = Number(String(first).replaceAll(",", ""));
      if (second) {
        const to = Number(String(second).replaceAll(",", ""));
        return `${formatMoney(from, currency, language)}–${formatMoney(to, currency, language)}`;
      }
      return formatMoney(from, currency, language);
    })
    .replace("the best ₹ you'll spend", language === "zh-CN" ? "非常值得花这笔钱" : "well worth the money");
}

export function localized(language: Language, english: string, chinese: string): string {
  return language === "zh-CN" ? chinese : english;
}

const DESTINATION_NAMES: Record<string, string> = {
  goa: "果阿",
  manali: "马纳利",
  rishikesh: "瑞诗凯诗",
  jaipur: "斋浦尔",
  udaipur: "乌代浦",
  jaisalmer: "杰伊瑟尔梅尔",
  kasol: "卡索尔和托什",
  shimla: "西姆拉",
  mussoorie: "穆索里",
  ladakh: "列城与拉达克",
  spiti: "斯皮蒂谷",
  varanasi: "瓦拉纳西",
  amritsar: "阿姆利则",
  agra: "阿格拉",
  darjeeling: "大吉岭",
  gangtok: "甘托克与锡金",
  meghalaya: "西隆与乞拉朋齐",
  andaman: "安达曼群岛",
  munnar: "蒙纳尔",
  alleppey: "阿勒皮",
  varkala: "瓦尔卡拉",
  pondicherry: "本地治里",
  ooty: "乌蒂与库努尔",
  coorg: "库格",
  gokarna: "戈卡纳",
  hampi: "亨比",
  lonavala: "洛纳瓦拉",
  kutch: "卡奇盐沼",
  ranthambore: "伦滕波尔",
  corbett: "吉姆·科贝特",
  mcleodganj: "麦克劳德甘吉",
  auli: "奥利",
  kashmir: "斯利那加与古尔马尔格",
  thailand: "曼谷与普吉",
  dubai: "迪拜",
  vietnam: "河内与下龙湾",
  bali: "巴厘岛",
  nepal: "加德满都与博卡拉",
  srilanka: "斯里兰卡",
  maldives: "马尔代夫",
  singapore: "新加坡",
};

const ORIGIN_NAMES: Record<string, string> = {
  delhi: "德里",
  mumbai: "孟买",
  bengaluru: "班加罗尔",
  chennai: "金奈",
  kolkata: "加尔各答",
  hyderabad: "海得拉巴",
  pune: "浦那",
  ahmedabad: "艾哈迈达巴德",
  jaipur: "斋浦尔",
  chandigarh: "昌迪加尔",
  lucknow: "勒克瑙",
  kochi: "科钦",
  indore: "印多尔",
  bhopal: "博帕尔",
  patna: "巴特那",
  guwahati: "古瓦哈蒂",
  nagpur: "那格浦尔",
  bhubaneswar: "布巴内斯瓦尔",
  surat: "苏拉特",
  coimbatore: "哥印拜陀",
  dehradun: "德拉敦",
  vizag: "维沙卡帕特南",
};

export function destinationName(
  id: string,
  english: string,
  language: Language
): string {
  return language === "zh-CN" ? DESTINATION_NAMES[id] || english : english;
}

export function originName(id: string, english: string, language: Language): string {
  return language === "zh-CN" ? ORIGIN_NAMES[id] || english : english;
}

const VIBES: Record<string, string> = {
  beach: "海滩",
  mountains: "山川",
  snow: "雪景",
  heritage: "人文古迹",
  spiritual: "心灵之旅",
  adventure: "探险",
  party: "派对",
  honeymoon: "浪漫",
  nature: "自然",
  wildlife: "野生动物",
  food: "美食",
  desert: "沙漠",
};

export function vibeName(id: string, english: string, language: Language): string {
  return language === "zh-CN" ? VIBES[id] || english : english;
}

const DESCRIPTIONS: Record<string, string> = {
  goa: "海滩、葡式街巷、落日与夜生活。",
  manali: "雪山、苹果园、咖啡馆与索朗谷探险。",
  rishikesh: "恒河晚祷、漂流、瑜伽与河畔咖啡馆。",
  jaipur: "粉红之城：堡垒、宫殿、市集与王室美食。",
  udaipur: "湖泊之城：宫殿、屋顶餐厅与日落。",
  jaisalmer: "黄金之城：活态堡垒与塔尔沙漠营地。",
  kasol: "帕尔瓦蒂河谷背包客据点：河流、咖啡馆与徒步。",
  shimla: "殖民山城、小火车与白雪覆盖的库夫里。",
  mussoorie: "山中皇后：兰多尔小巷与杜恩谷景观。",
  ladakh: "高山隘口、班公湖蓝与古老寺院。",
  spiti: "冷沙漠峡谷：古寺与璀璨星空。",
  varanasi: "千年古城：河坛、晚祷与巷弄小吃。",
  amritsar: "金庙、瓦加边境仪式与地道旁遮普美食。",
  agra: "泰姬陵日出、莫卧儿建筑与旧城街巷。",
  darjeeling: "茶园、大吉岭喜马拉雅铁路与干城章嘉峰。",
  gangtok: "高山湖泊、寺院与锡金之美。",
  meghalaya: "云、瀑布、活根桥与湿润山林。",
  andaman: "蓝色泻湖、珊瑚潜水与清静海岛。",
  munnar: "茶山、薄雾、湖泊与野生动物。",
  alleppey: "棕榈水道、船屋与喀拉拉慢生活。",
  varkala: "红色悬崖、海滩、瑜伽与夜间咖啡馆。",
  pondicherry: "法式街区、海滨漫步与精品咖啡馆。",
  ooty: "蓝山、茶园与怀旧小火车。",
  coorg: "咖啡庄园、雾林与山区瀑布。",
  gokarna: "寺庙与清静海滩，轻松自在的节奏。",
  hampi: "巨石地貌、寺庙废墟与传奇落日。",
  lonavala: "季风瀑布、要塞与周末山景。",
  kutch: "白色盐漠、手工艺与月光之夜。",
  ranthambore: "在莫卧儿遗迹间寻找野生老虎。",
  corbett: "河谷森林、象群与北印度经典野生游。",
  mcleodganj: "藏族文化、寺院、咖啡馆与喜马拉雅步道。",
  auli: "雪坡、缆车与高山草甸。",
  kashmir: "高山湖泊、草甸、花园与克什米尔美食。",
  thailand: "寺庙、热带海岛、街头美食与夜生活。",
  dubai: "沙漠探险、未来天际线与购物。",
  vietnam: "古街、美食与下龙湾喀斯特海岛。",
  bali: "水稻梯田、寺庙、海浪与热带度假村。",
  nepal: "喜马拉雅景观、寺庙、湖泊与实惠探险。",
  srilanka: "文化、茶山与印度洋海岸。",
  maldives: "蓝色潟湖、珊瑚礁与岛屿度假。",
  singapore: "未来花园、世界美食与亲子景点。",
};

export function destinationDescription(
  id: string,
  english: string,
  language: Language
): string {
  return language === "zh-CN" ? DESCRIPTIONS[id] || english : english;
}

const STATE_NAMES: Record<string, string> = {
  Goa: "果阿邦",
  "Himachal Pradesh": "喜马偕尔邦",
  Uttarakhand: "北阿坎德邦",
  Rajasthan: "拉贾斯坦邦",
  Ladakh: "拉达克",
  "Uttar Pradesh": "北方邦",
  Punjab: "旁遮普邦",
  "West Bengal": "西孟加拉邦",
  Sikkim: "锡金",
  Meghalaya: "梅加拉亚邦",
  "Andaman & Nicobar": "安达曼-尼科巴群岛",
  Kerala: "喀拉拉邦",
  Puducherry: "本地治里",
  "Tamil Nadu": "泰米尔纳德邦",
  Karnataka: "卡纳塔克邦",
  Maharashtra: "马哈拉施特拉邦",
  Gujarat: "古吉拉特邦",
  "Jammu & Kashmir": "查谟和克什米尔",
  Thailand: "泰国",
  UAE: "阿联酋",
  Vietnam: "越南",
  Indonesia: "印度尼西亚",
  Nepal: "尼泊尔",
  "Sri Lanka": "斯里兰卡",
  Maldives: "马尔代夫",
  Singapore: "新加坡",
};

export function stateName(english: string, language: Language): string {
  return language === "zh-CN" ? STATE_NAMES[english] || english : english;
}

const HIGHLIGHTS_ZH: Record<string, string[]> = {
  goa: ["漫步北果阿海滩与派对街区", "观赏阿瓜达堡日落", "参观老果阿教堂与拉丁街区", "探索帕洛勒姆和蝴蝶海滩", "在安朱纳市集购物", "雨季外参加杜德萨加尔瀑布吉普之旅"],
  manali: ["漫步马纳利商业街与老城咖啡馆", "参观森林中的哈迪姆巴神庙", "在索朗谷体验滑翔与雪景", "穿越阿塔尔隧道前往西苏", "申请许可后游览罗唐山口", "徒步乔吉尼瀑布"],
  rishikesh: ["体验希夫布里至瑞诗凯诗漂流", "观看恒河河坛日落晚祷", "漫步拉克什曼与拉姆吊桥", "参观披头士修行处", "徒步尼尔加尔瀑布", "在莫汉查蒂体验蹦极"],
  jaipur: ["参观琥珀堡及灯光秀", "日出时欣赏风之宫", "游览城市宫殿与简塔曼塔", "在纳哈加尔堡看日落", "逛乔哈里与巴布市集", "在焦基达尼享用拉贾斯坦晚宴"],
  udaipur: ["参观湖上城市宫殿群", "乘船游览皮丘拉湖", "观看巴戈雷民俗舞", "在季风宫看日落", "漫步安布赖河坛", "在湖畔屋顶餐厅用餐"],
  jaisalmer: ["参观杰伊瑟尔梅尔金色堡垒", "欣赏帕特旺哈韦利石雕", "在萨姆沙丘体验骆驼之旅", "住一晚民乐沙漠营地", "日出时游览加迪萨尔湖", "欣赏巴达巴格陵墓日落"],
  kasol: ["在河畔咖啡馆放慢脚步", "沿帕尔瓦蒂河步行至查拉尔", "徒步基尔甘加温泉", "俯瞰托什村景色", "参观马尼卡兰温泉寺", "在营地参加篝火之夜"],
  shimla: ["乘坐卡尔卡至西姆拉小火车", "漫步商场路与山脊", "徒步贾库寺", "在库夫里赏雪与骑牦牛", "参观基督教堂", "一日游查伊尔宫"],
  mussoorie: ["漫步商场路并乘缆车登冈山", "探索兰多尔咖啡馆与拉尔蒂巴", "游览凯姆普蒂瀑布", "漫步骆驼背山路", "在乔治·埃弗里斯特故居看日落", "短途前往丹诺尔蒂"],
  ladakh: ["在列城适应高原并游览香提佛塔", "参观磁山与帕塔尔萨希布", "驾车穿越卡敦拉山口", "探索努布拉谷与洪德沙丘", "在班公湖留宿", "参观提克赛与赫米斯寺"],
  spiti: ["游览卡扎市集与民宿", "参观基寺", "欣赏基伯村与奇查姆桥", "探访朗扎化石村与佛像", "参观欣达姆寺与湖泊", "晴日环游钱德拉塔尔湖"],
  varanasi: ["观赏达沙什瓦梅德河坛晚祷", "日出乘船沿河坛巡游", "参观卡西毗湿奴神庙长廊", "从船上了解马尼卡尼卡河坛", "漫步阿西河坛", "短途前往鹿野苑"],
  amritsar: ["夜游金庙并体验免费食堂", "参观贾利安瓦拉巴格", "观看瓦加边境降旗仪式", "游览印巴分治博物馆", "漫步文化街", "参观戈宾德加尔堡"],
  agra: ["日出参观泰姬陵", "游览阿格拉堡", "在梅塔布花园看泰姬日落", "参观小泰姬陵", "一日游法塔赫布尔西格里", "在基纳里市场品尝佩塔糖"],
  darjeeling: ["在老虎山看干城章嘉峰日出", "体验大吉岭喜马拉雅小火车", "参观巴塔西亚环形铁路", "游览快乐谷茶园", "参观和平塔", "在商场路与乔拉斯塔漫步"],
  gangtok: ["夜间漫步 MG 商业街", "游览措姆戈湖与巴巴庙", "申请许可后穿越纳图拉山口", "参观隆德寺", "乘缆车俯瞰甘托克", "安排两晚北锡金行程"],
  meghalaya: ["漫步西隆病房湖与警察集市", "徒步双层活根桥", "观赏七姊妹瀑布", "在道基清澈河面划船", "参观净村毛恩兰朗", "探索莱特卢姆峡谷"],
  andaman: ["参观布莱尔港蜂巢监狱声光秀", "乘船前往哈夫洛克岛", "在拉达纳加海滩看日落", "在象海滩浮潜或潜水", "漫步卡拉帕塔海滩", "前往尼尔岛天然桥"],
  munnar: ["在茶园与茶叶博物馆漫步", "游览埃拉维库拉姆国家公园", "欣赏马图佩蒂湖与回声点", "登顶景观台", "清晨乘吉普前往科卢库马莱", "参观香料园"],
  alleppey: ["乘船屋游览喀拉拉水巷", "在乡间小河泛舟", "观赏阿勒皮海滩日落", "参观马拉里库拉姆古塔", "体验安巴拉普扎寺与渔村", "品尝传统喀拉拉宴"],
  varkala: ["漫步瓦尔卡拉红色悬崖", "在帕帕纳沙姆海滩看日落", "体验崖顶瑜伽课", "游览贾纳尔达纳寺", "在海边咖啡馆休憩", "前往附近的卡帕平静海滩"],
  pondicherry: ["漫步法式白镇街区", "清晨沿海滨长廊散步", "参观奥罗维尔", "探索斯里奥罗宾多修行所", "在精品咖啡馆休憩", "短途前往天堂海滩"],
  ooty: ["搭乘尼尔吉里小火车", "漫步乌蒂植物园与湖畔", "参观多达贝塔峰", "游览茶园与工厂", "前往库努尔西姆斯公园", "在雾山景观台看日落"],
  coorg: ["探访咖啡庄园", "参观阿贝瀑布", "在拉贾座观景台看日落", "游览杜巴雷象营", "漫步塔拉考韦里野生区", "参观纳马德罗林格寺"],
  gokarna: ["徒步连接奥姆海滩与库德尔海滩", "参观马哈巴勒什瓦拉寺", "在帕拉迪斯海滩休息", "清晨沿海岸线散步", "参加日落瑜伽", "在海边小屋用餐"],
  hampi: ["探索维卢帕克沙寺与河畔遗迹", "在马坦加山看日出", "参观维塔拉寺与石车", "参观莲花宫殿", "乘船穿越通加巴德拉河", "探索巨石地貌与水渠"],
  lonavala: ["季风时观赏布希大坝与瀑布", "参观卡尔拉或巴贾石窟", "游览老虎峰", "徒步洛哈加德堡", "在保姆公园放松", "在潘奇尼湖划船"],
  kutch: ["月夜漫步白色盐漠", "参观库奇手工艺村", "参观卡拉东加尔山与黑山", "探索迪奥要塞与海滩", "游览宫殿与博物馆", "参加盐沼文化节演出"],
  ranthambore: ["安排晨间或傍晚野生虎园吉普游", "参观伦滕波尔堡", "在帕达姆湖观赏野生动物", "参观苏鲁谷树湖", "探访古庙与石桥", "日落时返回野外观察点"],
  corbett: ["在达卡拉区体验野生动物吉普游", "清晨探索比朱拉尼区", "游览加尔吉亚寺", "在科西河畔散步", "参观科贝特博物馆", "参加自然导览与观鸟"],
  mcleodganj: ["参观达赖喇嘛寺与藏传文化", "徒步至荼加拉瀑布", "前往纳迪山坡观看雪峰", "探索麦克劳德甘吉咖啡馆", "游览甘嘉达拉克寺", "短途前往白格苏瀑布"],
  auli: ["乘缆车欣赏高山草甸", "参加冬季滑雪课程", "游览古尔索森林与湖泊", "在库阿里山口徒步", "参观乔希马特寺镇", "晴日拍摄南达德维峰"],
  kashmir: ["乘船游览达尔湖", "探索莫卧儿花园", "前往古尔马尔格乘缆车", "游览帕哈尔加姆溪谷", "在索纳玛格冰川景区远足", "体验船屋与克什米尔手工艺"],
  thailand: ["参观曼谷寺庙与大皇宫", "体验水上市集与街头美食", "乘船游览普吉湾海岛", "在甲米海滩观落日", "参加料理或泰拳课程", "探索夜市与屋顶酒吧"],
  dubai: ["参观哈利法塔与迪拜泉", "体验沙漠冲沙与晚宴", "探索老城区与香料市场", "游览迪拜滨海与海滩", "参观未来博物馆", "在沙滩与现代购物区放松"],
  vietnam: ["漫步河内古城与湖畔", "品尝街头咖啡与越南美食", "乘船游览下龙湾", "参观升龙皇城与文庙", "探索宁平山水", "欣赏水上木偶戏与夜市"],
  bali: ["探访乌布稻田与梯田", "参观海神庙或乌鲁瓦图庙", "体验南部海滩与冲浪", "游览瀑布与梯田", "享受巴厘按摩与温泉", "在海岛咖啡馆赏日落"],
  nepal: ["漫步加德满都杜巴广场", "参观猴庙与博达哈佛塔", "前往博卡拉湖畔", "清晨观看鱼尾峰", "体验滑翔伞与短途徒步", "探访帕坦古城与工艺街"],
  srilanka: ["在康提参观佛牙寺", "乘火车穿越茶山", "徒步锡吉里亚狮子岩", "探索加勒古堡", "在南海岸观赏鲸鱼或冲浪", "游览本托塔或米内里亚野生公园"],
  maldives: ["浮潜珊瑚礁与泻湖", "参加海豚巡航", "在白沙海滩看日落", "体验水上别墅", "尝试潜水或皮划艇", "半天参观首都马累"],
  singapore: ["游览滨海湾花园与擎天树", "参观圣淘沙亲子景点", "探索牛车水与小印度", "品尝小贩中心美食", "漫步滨海湾与艺术科学馆", "夜游新加坡动物园或河畔"],
};

const FOODS_ZH: Record<string, string[]> = {
  goa: ["果阿鱼餐", "香辣虾", "葡式猪肉咖喱", "椰奶千层甜点"],
  manali: ["希姆拉馒头", "鳟鱼", "喜马偕尔传统套餐", "饺子与藏面"],
  rishikesh: ["北印度土豆炸饼", "拉姆吊桥酸奶饮品", "以色列与意式素食"],
  jaipur: ["拉贾斯坦扁豆面饼", "葱香炸饼", "酸奶甜饮", "蜂窝甜糕"],
  udaipur: ["拉贾斯坦豆面套餐", "辣椒炸包", "鹰嘴豆蔬菜", "牛奶甜饼"],
  jaisalmer: ["干豆与浆果炖菜", "芝麻甜球", "拉贾斯坦豆面餐", "奶甜酸奶"],
  kasol: ["以色列拼盘", "河谷鳟鱼", "锡克免费素食餐"],
  shimla: ["鹰嘴豆咖喱", "喜马偕尔蒸饺", "山城烘焙甜点"],
  mussoorie: ["查尔杜坎煎饼", "山景方便面", "烤蛋小面包"],
  ladakh: ["藏面汤", "拉达克面团汤", "酥油茶", "杏子酱"],
  spiti: ["藏面汤", "蒸馒头", "沙棘茶"],
  varanasi: ["辣土豆炸饼", "贝叶槟榔", "冬季奶泡甜品", "番茄街头小吃"],
  amritsar: ["阿姆利则烤饼", "传统酸奶饮", "旁遮普鱼", "经典扁豆"],
  agra: ["阿格拉白糖甜", "炸面饼与甜圈", "莫卧儿香饭"],
  darjeeling: ["藏式饺子", "藏面汤", "大吉岭首摘茶"],
  gangtok: ["西藏饺子", "藏面汤", "尼泊尔米饼", "腌猪肉"],
  meghalaya: ["卡西红米肉饭", "猪肉芝麻咖喱", "米糕", "发酵豆酱"],
  andaman: ["烤海鱼", "龙虾", "椰香虾咖喱"],
  munnar: ["喀拉拉全席", "米煎饼与炖菜", "椰奶米卷"],
  alleppey: ["鸭肉咖喱", "鱼肉香蕉叶餐", "海鲜喀拉拉餐"],
  varkala: ["椰香海鲜", "喀拉拉咖喱", "海崖素食早餐"],
  pondicherry: ["法式烘焙", "克里奥尔咖喱", "海鲜咖喱饭"],
  ooty: ["尼尔吉里茶", "家常南印度餐", "山城手作巧克力"],
  coorg: ["库格猪肉咖喱", "米粿", "现磨咖啡"],
  gokarna: ["南印度米餐", "海鲜咖喱", "海边椰子饮"],
  hampi: ["南印度咖喱餐", "玉米粥", "香蕉叶午餐"],
  lonavala: ["花生糖", "热辣土豆饼", "马哈拉施特拉小吃"],
  kutch: ["古吉拉特全席", "扁豆与小米饼", "甜辣奶昔"],
  ranthambore: ["拉贾斯坦烤饼", "乡村豆面餐", "奶甜点"],
  corbett: ["北印度咖喱", "山村粗粮饼", "河畔烧烤"],
  mcleodganj: ["藏式饺子", "牛肉或蔬菜藏面", "藏式酥油茶"],
  auli: ["山村扁豆饭", "烤粗粮饼", "热姜茶"],
  kashmir: ["克什米尔传统套餐", "番红花米饭", "羊肉咖喱", "克什米尔茶"],
  thailand: ["泰式炒河粉", "冬阴功汤", "绿咖喱", "芒果糯米饭"],
  dubai: ["阿拉伯烤肉", "鹰嘴豆泥", "香料米饭", "当地海鲜"],
  vietnam: ["越南河粉", "法棍三明治", "春卷", "滴漏咖啡"],
  bali: ["印尼炒饭", "烧猪饭", "沙爹烤肉", "叁巴辣酱"],
  nepal: ["尼泊尔套餐", "藏饺", "尼泊尔米饼"],
  srilanka: ["椰香咖喱与米饭", "炒面饼", "狮子鱼馒头", "锡兰茶"],
  maldives: ["金枪鱼咖喱", "椰子扁面包", "香料鲜鱼", "椰香甜品"],
  singapore: ["海南鸡饭", "辣椒螃蟹", "叻沙", "肉骨茶"],
};

const TIPS_ZH = [
  "提前比较住宿与交通价格，旺季和节假日前尽早预订。",
  "预留适度缓冲时间，并把门票、许可证与当地天气纳入计划。",
  "优先选择有口碑的司机、向导和活动商；先确认全部费用。",
  "节约时间时可从中心区域入住，低预算时可选择交通便利的郊区。",
];

export function destinationItems(
  id: string,
  english: string[],
  kind: "highlights" | "food" | "tips" | "skip",
  language: Language
): string[] {
  if (language !== "zh-CN") return english;
  if (kind === "highlights") {
    const items = HIGHLIGHTS_ZH[id];
    return items || [
      `探索${DESTINATION_NAMES[id]}的代表性景点与街区`,
      "安排一次当地自然景观体验",
      "参观人文古迹并品尝传统美食",
      "预留半天漫步、购物与休息",
    ];
  }
  if (kind === "food") {
    return FOODS_ZH[id] || ["当地招牌主食", "传统甜点", "特色茶饮与街头小吃"];
  }
  if (kind === "tips") return TIPS_ZH.slice(0, Math.max(3, english.length));
  return ["避开高价临时推销，预订前核实价格、资质与包含项目。"];
}

export function durationLabel(hours: number, language: Language): string {
  if (language !== "zh-CN") return hours < 1 ? `${Math.round(hours * 60)} min` : hours < 24 ? `${Math.round(hours * 2) / 2} hrs` : `${Math.floor(hours / 24)}d ${Math.round(hours % 24)}h`;
  if (hours < 1) return `${Math.round(hours * 60)}分钟`;
  if (hours < 24) return `${Math.round(hours * 2) / 2}小时`;
  return `${Math.floor(hours / 24)}天${Math.round(hours % 24)}小时`;
}

export function transportName(mode: string, english: string, language: Language): string {
  if (language !== "zh-CN") return english;
  return ({ flight: "飞机", train: "火车（空调三等）", bus: "空调巴士", car: "自驾" } as Record<string, string>)[mode] || english;
}

export function weatherLabel(label: string, language: Language): string {
  if (language !== "zh-CN") return label;
  const map: Record<string, string> = {
    Freezing: "严寒", Cold: "寒冷", Pleasant: "宜人", Warm: "温暖", Hot: "炎热", Rainy: "多雨",
  };
  return map[label] || "天气舒适";
}

export function groupLabel(group: string, language: Language): string {
  if (language !== "zh-CN") return group;
  return ({ friends: "朋友同行", couple: "情侣", solo: "独自旅行", family: "家庭" } as Record<string, string>)[group] || group;
}

export function flagText(message: string, language: Language): string {
  if (language !== "zh-CN") return message;
  if (message.includes("off-season")) return "当前为淡季：价格通常更低，但部分景点或活动可能暂停。";
  if (message.includes("Long journey")) return "这段旅程较长；可增加天数或改用更快的交通方式。";
  if (message.includes("High altitude")) return "目的地海拔较高：抵达后建议休息一天适应环境。";
  if (message.startsWith("🛂")) return "🛂 出发前请查询最新签证、入境与护照要求。";
  return "请在预订前核实目的地的最新交通、天气与入境要求。";
}

export function localizedVisa(visa: string, language: Language): string {
  if (language !== "zh-CN") return visa;
  if (/visa.free|no visa/i.test(visa)) return "符合条件的旅行者通常免签或可落地签；请以出发前官方公告为准。";
  return "出入境及签证要求会变化；预订前请查询官方最新规定。";
}

export const MONTH_NAMES_ZH = [
  "一月", "二月", "三月", "四月", "五月", "六月",
  "七月", "八月", "九月", "十月", "十一月", "十二月",
];
