const translations = {
  en: {
    invoice: "INVOICE",
    shopTagline: "ALL OVER INDIA",
    mobile: "Mobile",
    customer: "Customer",
    address: "Address",
    phone: "Phone number",
    productDetails: "Product details",
    product: "Product",
    rate: "Rate",
    weightPerBag: "Weight / bag",
    bags: "Bags",
    amount: "Amount",
    currentBill: "Current bill",
    previousPending: "Previous pending",
    transportCharge: "Transport charge",
    totalPayable: "Total amount payable",
  },
  ta: {
    invoice: "விலைப்பட்டியல்",
    shopTagline: "இந்தியா முழுவதும்",
    mobile: "கைபேசி",
    customer: "வாடிக்கையாளர்",
    address: "முகவரி",
    phone: "கைபேசி எண்",
    productDetails: "பொருள் விவரங்கள்",
    product: "பொருள்",
    rate: "விலை",
    weightPerBag: "எடை / மூட்டை",
    bags: "மூட்டைகள்",
    amount: "தொகை",
    currentBill: "நடப்பு விலைப்பட்டியல்",
    previousPending: "முந்தைய நிலுவை",
    transportCharge: "போக்குவரத்துக் கட்டணம்",
    totalPayable: "செலுத்த வேண்டிய மொத்தத் தொகை",
  },
};

const tamilProductNames = {
  lemon: "எலுமிச்சை",
  amla: "நெல்லிக்காய்",
  drumstick: "முருங்கைக்காய்",
  garlic: "பூண்டு",
  mango: "மாம்பழம்",
};

export const getInvoiceTranslations = (language) => translations[language] || translations.en;

export const translateProductName = (name, language) => {
  if (language !== "ta") return name;
  return tamilProductNames[name?.trim().toLowerCase()] || name;
};

export const formatInvoiceCurrency = (amount, language) => {
  const formattedAmount = new Intl.NumberFormat(language === "ta" ? "ta-IN" : "en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

  return language === "ta" ? `₹ ${formattedAmount}` : `Rs. ${formattedAmount}`;
};
