import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import BillDetails from "../../../components/BillDetails/BillDetails";
import Button from "../../../components/Button/Button";
import FieldInput from "../../../components/Field/Field";
import Heading from "../../../components/Heading/Heading";
import Icon from "../../../components/Icon/Icon";
import Modal from "../../../components/Modal/Modal";
import Text from "../../../components/Text/Text";
import { useInvoiceDownload } from "../../../components/InvoiceDownload/useInvoiceDownload";
import useInvoice from "../../../hooks/useInvoice";
import { createInvoicePdfBlob } from "../../../utils/invoicePdf";
import styles from "./style.module.css";

const ViewBillPage = () => {
  const { billId } = useParams();
  const navigate = useNavigate();
  const { bill, loading, error } = useInvoice(billId);
  const { requestInvoiceDownload, downloadingId } = useInvoiceDownload();
  const [language, setLanguage] = useState("en");
  const [shareBill, setShareBill] = useState(null);
  const [shareChannel, setShareChannel] = useState("whatsapp");
  const [recipients, setRecipients] = useState({ whatsapp: "", email: "" });
  const [shareFile, setShareFile] = useState(null);
  const [shareFileLanguage, setShareFileLanguage] = useState("");
  const [shareError, setShareError] = useState("");
  const [sharing, setSharing] = useState(false);
  const preparingShare = Boolean(
    shareBill && !shareError && (!shareFile || shareFileLanguage !== language),
  );

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  useEffect(() => {
    if (!shareBill) return undefined;
    let cancelled = false;

    const prepareInvoice = async () => {
      try {
        const pdf = await createInvoicePdfBlob(shareBill, language);
        const filename = `${String(shareBill.id || "invoice").replace(/[\\/:*?"<>|]/g, "-")}.pdf`;
        const file = new File([pdf], filename, { type: "application/pdf" });
        if (!cancelled) {
          setShareFile(file);
          setShareFileLanguage(language);
        }
      } catch (preparationError) {
        if (!cancelled) {
          setShareError(preparationError instanceof Error ? preparationError.message : String(preparationError));
        }
      }
    };

    prepareInvoice();
    return () => {
      cancelled = true;
    };
  }, [shareBill, language]);

  const openShareDialog = () => {
    const hasPhone = Boolean(bill.customerPhone?.trim());
    setRecipients({ whatsapp: bill.customerPhone || "", email: "" });
    setShareChannel(hasPhone ? "whatsapp" : "email");
    setShareError("");
    setShareFile(null);
    setShareFileLanguage("");
    setShareBill(bill);
  };

  const closeShareDialog = () => {
    if (!sharing) setShareBill(null);
  };

  const shareInvoice = async () => {
    const recipient = recipients[shareChannel].trim();
    if (shareChannel === "whatsapp" && recipient.replace(/\D/g, "").length < 7) {
      setShareError("Enter a valid customer phone number.");
      return;
    }
    if (shareChannel === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      setShareError("Enter a valid customer email address.");
      return;
    }
    if (!shareFile || shareFileLanguage !== language) return;
    if (typeof navigator.share !== "function") {
      setShareError("File sharing is not supported in this browser. Try a supported mobile browser.");
      return;
    }
    setShareError("");
    setSharing(true);
    try {
      if (navigator.canShare && !navigator.canShare({ files: [shareFile] })) {
        throw new Error("This browser cannot share PDF attachments. Try a supported mobile browser.");
      }
      await navigator.share({
        files: [shareFile],
        title: `Invoice ${shareBill.id}`,
        text: shareChannel === "whatsapp"
          ? `Invoice ${shareBill.id} for ${shareBill.customerName}. WhatsApp number: ${recipient}`
          : `Invoice ${shareBill.id} for ${shareBill.customerName}. Email address: ${recipient}`,
      });
      setShareBill(null);
    } catch (shareFailure) {
      if (shareFailure?.name !== "AbortError") {
        setShareError(shareFailure instanceof Error ? shareFailure.message : String(shareFailure));
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.heading}>
        <div>
          <Heading>Bill details</Heading>
          <Text>{bill ? `Invoice ${bill.id}` : "Review the saved invoice."}</Text>
        </div>
        {bill && (
          <div className={styles.headingActions}>
            <button
              type="button"
              className={`${styles.languageToggle} ${language === "ta" ? styles.tamilLanguage : ""}`}
              role="switch"
              aria-checked={language === "ta"}
              aria-label={`Bill language: ${language === "ta" ? "Tamil" : "English"}`}
              onClick={() => {
                setLanguage((current) => (current === "en" ? "ta" : "en"));
                setShareError("");
              }}
            >
              <span className={language === "en" ? styles.selectedLanguage : ""}>English</span>
              <span className={language === "ta" ? styles.selectedLanguage : ""}>தமிழ்</span>
              <span className={styles.languageToggleIndicator} aria-hidden="true" />
            </button>
            <Button variant="secondary" onClick={() => navigate(`/dashboard/bills/${encodeURIComponent(bill.id)}/edit`)}>
              <Icon name="edit" size={16} /> Edit bill
            </Button>
            <Button variant="secondary" onClick={() => navigate("/dashboard/bills")}>All bills</Button>
          </div>
        )}
      </div>
      {loading && <Text role="status">Loading bill details...</Text>}
      {bill && (
        <>
          <BillDetails bill={bill} language={language} />
          <div className={styles.downloadActions}>
            <Button variant="secondary" size="large" onClick={openShareDialog}>
              <Icon name="share" size={17} /> Share invoice
            </Button>
            <Button size="large" loading={Boolean(downloadingId)} onClick={() => requestInvoiceDownload(bill, language)}>
              <Icon name="download" size={17} /> Download PDF
            </Button>
          </div>
        </>
      )}
      {shareBill && (
        <Modal
          title="Share invoice"
          onClose={closeShareDialog}
          size="small"
          footer={(
            <div className={styles.shareActions}>
              <Button variant="secondary" onClick={closeShareDialog} disabled={sharing}>Cancel</Button>
              <Button
                loading={sharing}
                disabled={preparingShare || !shareFile || shareFileLanguage !== language}
                onClick={shareInvoice}
              >
                <Icon name="share" size={16} /> Share PDF
              </Button>
            </div>
          )}
        >
          <div className={styles.shareDialog}>
            <Text>Choose where to share the PDF attachment.</Text>
            <div className={styles.shareMethods} role="group" aria-label="Share method">
              <Button
                variant={shareChannel === "whatsapp" ? "primary" : "secondary"}
                aria-pressed={shareChannel === "whatsapp"}
                onClick={() => {
                  setShareChannel("whatsapp");
                  setShareError("");
                }}
              >
                <Icon name="phone" size={17} /> WhatsApp
              </Button>
              <Button
                variant={shareChannel === "email" ? "primary" : "secondary"}
                aria-pressed={shareChannel === "email"}
                onClick={() => {
                  setShareChannel("email");
                  setShareError("");
                }}
              >
                <Icon name="mail" size={17} /> Email
              </Button>
            </div>
            <FieldInput
              input={{
                name: "invoice-share-recipient",
                value: recipients[shareChannel],
                onChange: (event) => {
                  setRecipients((current) => ({ ...current, [shareChannel]: event.target.value }));
                  setShareError("");
                },
              }}
              meta={{}}
              label={shareChannel === "whatsapp" ? "Customer phone number" : "Customer email"}
              type={shareChannel === "whatsapp" ? "tel" : "email"}
              placeholder={shareChannel === "whatsapp" ? "Enter phone number" : "Enter email address"}
              required
            />
            <Text className={styles.shareHint}>
              {preparingShare
                ? "Preparing the PDF..."
                : "The PDF stays in memory. In the device share sheet, choose WhatsApp or email and select the customer. Your recipient is included in the share note."}
            </Text>
            {shareError && <Text className={styles.shareError} role="alert">{shareError}</Text>}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ViewBillPage;
