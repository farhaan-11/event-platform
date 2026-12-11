
import mongoose from "mongoose";

// label and type copied, so form edits keep old answers
const answerSchema = new mongoose.Schema(
  {
    fieldId: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, required: true },
    value: { type: mongoose.Schema.Types.Mixed },
  },
  { _id: false }
);

const registrationSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    registrationCode: { type: String, required: true },
    ticketCategoryId: { type: mongoose.Schema.Types.ObjectId, required: true },
    ticketCategoryName: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, default: "" },
    answers: { type: [answerSchema], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

registrationSchema.index({ registrationCode: 1 }, { unique: true });
// one registration per email per event
registrationSchema.index({ eventId: 1, email: 1 }, { unique: true });
registrationSchema.index({ eventId: 1, createdAt: -1 });
registrationSchema.index({ organizationId: 1, createdAt: -1 });

const Registration = mongoose.model("Registration", registrationSchema);

export default Registration;
