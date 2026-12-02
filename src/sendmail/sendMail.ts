import { Sendmail, SendmailBatch, TemplateQueryParams, TemplateBatchParams } from "../client/types";
import { Client } from "../client/nodeSendMail";

class SendMailClient extends Client {
    // to send mail
    sendMail (options: Sendmail) {
        return this.resultWithBody("POST", { options }, "v1.1/email");
    }

    // to send batch mail
    sendBatchMail (options: SendmailBatch) {
        return this.resultWithBody("POST", { options }, "v1.1/email/batch");
    }

    // to send mail with template
    sendMailWithTemplate (options: TemplateQueryParams) {
        const query = { options, isTemplate: true };

        return this.resultWithBody("POST", query, "v1.1/email/template");
    }

    mailBatchWithTemplate (options: TemplateBatchParams) {
        const query = { options, isTemplate: true };

        return this.resultWithBody("POST", query, "v1.1/email/template/batch");
    }
}

export { SendMailClient };