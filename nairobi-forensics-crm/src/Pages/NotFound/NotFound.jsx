import { Link, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaHome } from 'react-icons/fa';
import './NotFound.css';

const NotFound = () => {
    const navigate = useNavigate();

    return (
        <main className="not-found-page">
            <div className="not-found-content">
                <p className="not-found-code">404</p>
                <h1>Page not found</h1>
                <p className="not-found-description">
                    The page you requested does not exist or may have moved.
                </p>
                <Link className="not-found-home" to="/">
                    <FaHome aria-hidden="true" />
                    Back to home
                </Link>
                <button className="not-found-back" type="button" onClick={() => navigate(-1)}>
                    <FaArrowLeft aria-hidden="true" />
                    Go back
                </button>
            </div>
        </main>
    );
};

export default NotFound;
