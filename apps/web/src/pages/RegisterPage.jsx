import { BusinessRegistrationForm } from '../components/map-listing/index.js';

/**
 * Page dedicated to new business registration.
 */
export function RegisterPage() {
  return (
    <div className="form-stack">
      <header className="page-header">
        <h1>Business Registration</h1>
        <p>Add your Ethiopian business profile to the directory.</p>
      </header>
      <BusinessRegistrationForm />
    </div>
  );
}

export default RegisterPage;
