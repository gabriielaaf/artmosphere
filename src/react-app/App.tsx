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
import FollowRequests from "./pages/FollowRequests";
import Connections from "./pages/Connections";
import Movies from "./pages/Movies";
import MovieDetails from "./pages/MovieDetails";
import Series from "./pages/Series";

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
                <Route path="/requests" element={<FollowRequests />} />
                <Route path="/profile/:username/connections/:type" element={<Connections />} />
                <Route path="/discover/movies" element={<Movies />} />
                <Route path="/movies/:id" element={<MovieDetails />} />
                <Route path="/discover/series" element={<Series />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;