import { useState } from "react";
import { Link } from "react-router";
import { loginSchema, getFieldErrors } from "@app/shared";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage, getServerFieldErrors } from "../api/client.js";
import { Lock, Mail } from "lucide-react";
import AuthLayout from "../components/AuthLayout.jsx";
import Input from "../components/ui/Input.jsx";
import Button from "../components/ui/Button.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";

const emptyValues = { email: "", password: "" };

function LoginPage() {
  const { login } = useAuth();
  const [values, setValues] = useState(emptyValues);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // One handler for all inputs: the input's "name" says which value to update.
  // We also drop the red error under this field, so the message does not stay
  // stuck while the user is fixing it.
  function handleChange(event) {
    const { name, value } = event.target;
    setValues({ ...values, [name]: value });
    if (fieldErrors[name]) {
      const otherErrors = { ...fieldErrors };
      delete otherErrors[name];
      setFieldErrors(otherErrors);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFieldErrors({});
    setFormError("");

    // We check in the browser first with the same Zod schema the server uses.
    const result = loginSchema.safeParse(values);
    if (!result.success) {
      setFieldErrors(getFieldErrors(result.error));
      return;
    }

    setIsSubmitting(true);
    try {
      // On success GuestRoute sees the organization and moves us to the dashboard.
      await login(result.data.email, result.data.password);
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
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to manage your events."
      footer={
        <>
          New here?{" "}
          <Link to="/signup" className="font-medium text-indigo-600 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      {/* noValidate: we show our own error messages instead of the browser's popups. */}
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && <ErrorMessage message={formError} />}

        <Input
          label="Email"
          id="email"
          name="email"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="you@company.com"
          value={values.email}
          onChange={handleChange}
          error={fieldErrors.email}
        />
        <Input
          label="Password"
          id="password"
          name="password"
          type="password"
          icon={Lock}
          autoComplete="current-password"
          value={values.password}
          onChange={handleChange}
          error={fieldErrors.password}
        />

        <Button type="submit" variant="gradient" isLoading={isSubmitting} className="w-full">
          Log in
        </Button>
      </form>
    </AuthLayout>
  );
}

export default LoginPage;
