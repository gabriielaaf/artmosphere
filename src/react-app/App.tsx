import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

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
import SeriesDetails from "./pages/SeriesDetails";
import Music from "./pages/Music";
import ArtistDetails from "./pages/ArtistDetails";
import AlbumDetails from "./pages/AlbumDetails";
import Artists from "./pages/Artists";
import Albums from "./pages/Albums";
import Tracks from "./pages/Tracks";
import TrackDetails from "./pages/TrackDetails";
import Books from "./pages/Books";
import BookDetails from "./pages/BookDetails";
import AuthorDetails from "./pages/AuthorDetails";
import Library from "./pages/Library";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/register" element={<Register />} />
                <Route path="/login" element={<Login />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/profile/:username" element={<ProfilePage />} />
                <Route path="/profile/:username/favorites" element={<Library />} />
                <Route path="/discover/people" element={<DiscoverPeople />} />
                <Route path="/requests" element={<FollowRequests />} />
                <Route path="/profile/:username/connections/:type" element={<Connections />} />
                <Route path="/discover/movies" element={<Movies />} />
                <Route path="/movies/:id" element={<MovieDetails />} />
                <Route path="/discover/series" element={<Series />} />
                <Route path="/series/:id" element={<SeriesDetails />} />

                <Route path="/discover/music" element={<Music />}>
                    <Route index element={<Navigate to="artists" replace />} />
                    <Route path="artists" element={<Artists />} />
                    <Route path="albums" element={<Albums />} />
                    <Route path="tracks" element={<Tracks />} />
                </Route>

                <Route path="/music/artists/:id" element={<ArtistDetails />} />
                <Route path="/music/albums/:id" element={<AlbumDetails />} />
                <Route path="/music/tracks/:id" element={<TrackDetails />} />
                <Route path="/discover/books" element={<Books />} />
                <Route path="/books/:id" element={<BookDetails />} />
                <Route path="/books/authors/:id" element={<AuthorDetails />} />
                <Route path="/library" element={<Library />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;