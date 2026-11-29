import {
    BrowserRouter,
    Routes,
    Route,
} from "react-router-dom";

import Register from "./pages/Register";
import Login from "./pages/Login";
import Home from "./pages/Home";
import ProfilePage from "./pages/Profile";
import DiscoverPeople from "./pages/DiscoverPeople";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/register" element={<Register />} />
                <Route path="/login" element={<Login />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/profile/:username" element={<ProfilePage />} />
                <Route path="/discover/people" element={<DiscoverPeople />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;