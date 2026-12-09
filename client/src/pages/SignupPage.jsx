import { useState } from "react";
import { Link } from "react-router";
import { signupSchema, getFieldErrors } from "@app/shared";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage, getServerFieldErrors } from "../api/client.js";
import Input from "../components/ui/Input.jsx";
import Textarea from "../components/ui/Textarea.jsx";
import ImageInput from "../components/ui/ImageInput.jsx";
import Button from "../components/ui/Button.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import { getImageFileError } from "../utils/imageFile.js";

const emptyValues = {
  name: "",
  email: "",
  phone: "",
  password: "",
  description: "",
};

// The server reads signup as a multipart form, because it can carry the logo file.
function buildSignupFormData(cleanValues, logoFile) {
  const formData = new FormData();

  for (const fieldName of Object.keys(cleanValues)) {
    formData.append(fieldName, cleanValues[fieldName]);
  }

  if (logoFile) {
    formData.append("logo", logoFile);
  }

  return formData;
}

function SignupPage() {
  const { signup } = useAuth();
  const [values, setValues] = useState(emptyValues);
  const [logoFile, setLogoFile] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // One handler for all inputs: the input's "name" says which value to update.
  function handleChange(event) {
    const { name, value } = event.target;
    setValues({ ...values, [name]: value });
  }

  // We check the logo as soon as it is chosen, so a wrong file is never kept.
  function handleLogoChange(file) {
    const otherErrors = { ...fieldErrors };
    delete otherErrors.logo;

    if (!file) {
      setLogoFile(null);
      setFieldErrors(otherErrors);
      return;
    }

    const logoError = getImageFileError(file);
    if (logoError) {
      setLogoFile(null);
      setFieldErrors({ ...otherErrors, logo: logoError });
      return;
    }

    setLogoFile(file);
    setFieldErrors(otherErrors);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFieldErrors({});
    setFormError("");

    // We check in the browser first with the same Zod schema the server uses.
    const result = signupSchema.safeParse(values);
    if (!result.success) {
      setFieldErrors(getFieldErrors(result.error));
      return;
    }

    setIsSubmitting(true);
    try {
      // We send Zod's clean data (trimmed, phone without spaces) and the logo.
      // On success GuestRoute sees the organization and moves us to the dashboard.
      await signup(buildSignupFormData(result.data, logoFile));
    } catch (error) {
      const serverFieldErrors = getServerFieldErrors(error);
      if (serverFieldErrors) {
        setFieldErrors(serverFieldErrors);
      } else {
        setFormError(getErrorMessage(error));
      }
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-md p-8">
      <h1 className="mb-6 text-2xl font-bold text-gray-800">Create your organization account</h1>

      {/* noValidate: we show our own error messages instead of the browser's popups. */}
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && <ErrorMessage message={formError} />}

        <Input
          label="Organization name"
          id="name"
          name="name"
          autoComplete="organization"
          value={values.name}
          onChange={handleChange}
          error={fieldErrors.name}
        />
        <Input
          label="Email"
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange}
          error={fieldErrors.email}
        />
        <Input
          label="Phone"
          id="phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="+91 98765 43210"
          value={values.phone}
          onChange={handleChange}
          error={fieldErrors.phone}
        />
        <Input
          label="Password"
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={values.password}
          onChange={handleChange}
          error={fieldErrors.password}
        />
        <ImageInput
          label="Logo (optional)"
          id="logo"
          file={logoFile}
          onFileChange={handleLogoChange}
          error={fieldErrors.logo}
          hint="JPG, PNG or WEBP, up to 5 MB"
        />
        <Textarea
          label="Description (optional)"
          id="description"
          name="description"
          value={values.description}
          onChange={handleChange}
          error={fieldErrors.description}
        />

        <Button type="submit" isLoading={isSubmitting} className="w-full">
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-600">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-indigo-600 hover:underline">
          Log in
        </Link>
      </p>
    </main>
  );
}

export default SignupPage;
