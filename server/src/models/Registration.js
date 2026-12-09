// Registration = one person registered for one event (SPEC §1 Registration).
// It is a separate collection, because registrations grow and need search (D2).

import mongoose from "mongoose";

// One answer. We copy the field's label and type, so a later form edit
// never breaks an old registration (D6).
const answerSchema = new mongoose.Schema(
  {
    fieldId: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, required: true },
    // string, number, "YYYY-MM-DD" or a list of strings (checkbox), so we keep it flexible.
    value: { type: mongoose.Schema.Types.Mixed },
  },
  { _id: false }
);

const registrationSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    // Copied from the event, so dashboard queries can filter by organization (D10).
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    registrationCode: { type: String, required: true },
    ticketCategoryId: { type: mongoose.Schema.Types.ObjectId, required: true },
    // A copy of the ticket name, so renaming the ticket later does not change old registrations (D6).
    ticketCategoryName: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, default: "" },
    answers: { type: [answerSchema], default: [] },
  },
  // A registration is never edited, so we keep only createdAt.
  { timestamps: { createdAt: true, updatedAt: false } }
);

// SPEC §1 indexes.
registrationSchema.index({ registrationCode: 1 }, { unique: true });
// One registration per email per event (D5, A1). This also stops double-clicks.
registrationSchema.index({ eventId: 1, email: 1 }, { unique: true });
registrationSchema.index({ eventId: 1, createdAt: -1 });
registrationSchema.index({ organizationId: 1, createdAt: -1 });

const Registration = mongoose.model("Registration", registrationSchema);

export default Registration;
