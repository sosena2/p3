import { useNavigate } from 'react-router-dom';
import { BusinessRegistrationForm } from '../components/map-listing/index.js';

/**
 * Page dedicated to new business registration (Step 1 of onboarding).
 */
export function RegisterPage() {
  const navigate = useNavigate();

  return (
    <div className="stack-md">
      <header className="page-header">
        <div>
          <h1>Business Registration</h1>
          <p>Register your Ethiopian business profile before submitting a public listing.</p>
        </div>
        <div className="step-pills" aria-label="Onboarding steps">
          <span className="step-pill step-pill--active">1. Business Info</span>
          <span aria-hidden="true">&rarr;</span>
          <span className="step-pill">2. Submit Listing</span>
        </div>
      </header>
      <BusinessRegistrationForm
        onProceedToListing={(created) =>
          navigate(`/submissions?businessId=${encodeURIComponent(created.id)}`)
        }
      />
    </div>
  );
}

export default RegisterPage;
