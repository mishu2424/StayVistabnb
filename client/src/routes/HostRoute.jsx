import { Navigate } from "react-router-dom";
import useRole from "../hooks/useRole";
import PropTypes from "prop-types";
import LoadingSpinner from "../components/Shared/LoadingSpinner";

const HostRoute = ({ children }) => {
  const [role, isLoading] = useRole();

  if (isLoading) return <LoadingSpinner />;
  if (role === "host") return children;
  return <Navigate to="/dashboard" replace="true" />;
};

HostRoute.propTypes = {
  children: PropTypes.element,
};
export default HostRoute;
