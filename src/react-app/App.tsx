import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import type { ReactElement } from "react";

import Navbar from "./components/Navbar";
import OnboardingGate from "./components/OnboardingGate";

// Authentication

const Register = lazy(() => import("./pages/Register"));
const Login = lazy(() => import("./pages/Login"));

// Cultural preferences

const Onboarding = lazy(() => import("./pages/Onboarding"));
const Preferences = lazy(() => import("./pages/Preferences"));

// Social features

const Home = lazy(() => import("./pages/Home"));
const ProfilePage = lazy(() => import("./pages/Profile"));
const EditProfile = lazy(() => import("./pages/EditProfile"));
const Search = lazy(() => import("./pages/Search"));
const FollowRequests = lazy(() => import("./pages/FollowRequests"));
const Connections = lazy(() => import("./pages/Connections"));

// Explore

const Explore = lazy(() => import("./pages/Explore"));

// Movies

const Movies = lazy(() => import("./pages/Movies"));
const MovieDetails = lazy(() => import("./pages/MovieDetails"));

// Series

const Series = lazy(() => import("./pages/Series"));
const SeriesDetails = lazy(() => import("./pages/SeriesDetails"));

// Music

const Music = lazy(() => import("./pages/Music"));
const Artists = lazy(() => import("./pages/Artists"));
const Albums = lazy(() => import("./pages/Albums"));
const Tracks = lazy(() => import("./pages/Tracks"));
const ArtistDetails = lazy(() => import("./pages/ArtistDetails"));
const AlbumDetails = lazy(() => import("./pages/AlbumDetails"));
const TrackDetails = lazy(() => import("./pages/TrackDetails"));

// Books

const Books = lazy(() => import("./pages/Books"));
const BookDetails = lazy(() => import("./pages/BookDetails"));
const AuthorDetails = lazy(() => import("./pages/AuthorDetails"));

// Personal library

const Library = lazy(() => import("./pages/Library"));

// ==========================================
// PAGE LOADING INDICATOR
// ==========================================

function PageLoading({ fullScreen = false }: { fullScreen?: boolean }) {
    return (
        <div
            role="status"
            aria-label="Loading page"
            className={`flex items-center justify-center bg-background ${fullScreen ? "min-h-screen" : "min-h-[40vh]"
                }`}
        >
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-border border-t-primary" />
        </div>
    );
}

// ==========================================
// LAZY PAGE WRAPPER
// ==========================================

function lazyPage(element: ReactElement, fullScreen = false) {
    return (
        <Suspense fallback={<PageLoading fullScreen={fullScreen} />}>
            {element}
        </Suspense>
    );
}

// ==========================================
// APPLICATION ROUTES
// ==========================================

function App() {
    return (
        <BrowserRouter>
            <Routes>

                {/* Public routes */}

                <Route path="/register" element={lazyPage(<Register />, true)} />
                <Route path="/login" element={lazyPage(<Login />, true)} />

                {/* Authenticated routes */}

                <Route element={<OnboardingGate />}>

                    {/* Cultural preferences */}

                    <Route path="/onboarding" element={lazyPage(<Onboarding />, true)} />
                    <Route path="/preferences" element={lazyPage(<Preferences />, true)} />

                    {/* Main application layout */}

                    <Route element={<Navbar />}>

                        {/* Social feeds */}

                        <Route path="/" element={lazyPage(<Home />)} />
                        <Route path="/following" element={lazyPage(<Home feed="following" />)} />

                        {/* Explore */}

                        <Route path="/discover" element={lazyPage(<Explore />)} />

                        {/* Search people */}

                        <Route path="/search" element={lazyPage(<Search />)} />

                        {/* Redirect old People route */}

                        <Route
                            path="/discover/people"
                            element={<Navigate to="/search" replace />}
                        />

                        {/* Profiles */}

                        <Route path="/profile" element={lazyPage(<ProfilePage />)} />
                        <Route path="/profile/edit" element={lazyPage(<EditProfile />)} />
                        <Route path="/profile/:username" element={lazyPage(<ProfilePage />)} />
                        <Route path="/profile/:username/favorites" element={lazyPage(<Library />)} />
                        <Route path="/profile/:username/connections/:type" element={lazyPage(<Connections />)} />
                        <Route path="/requests" element={lazyPage(<FollowRequests />)} />
                        
                        {/* Movies */}

                        <Route path="/discover/movies" element={lazyPage(<Movies />)} />
                        <Route path="/movies/:id" element={lazyPage(<MovieDetails />)} />

                        {/* Series */}

                        <Route path="/discover/series" element={lazyPage(<Series />)} />
                        <Route path="/series/:id" element={lazyPage(<SeriesDetails />)} />

                        {/* Music */}

                        <Route path="/discover/music" element={lazyPage(<Music />)}>

                            <Route index element={<Navigate to="artists" replace />} />
                            <Route path="artists" element={lazyPage(<Artists />)} />
                            <Route path="albums" element={lazyPage(<Albums />)} />
                            <Route path="tracks" element={lazyPage(<Tracks />)} />

                        </Route>

                        <Route path="/music/artists/:id" element={lazyPage(<ArtistDetails />)} />
                        <Route path="/music/albums/:id" element={lazyPage(<AlbumDetails />)} />
                        <Route path="/music/tracks/:id" element={lazyPage(<TrackDetails />)} />

                        {/* Books */}

                        <Route path="/discover/books" element={lazyPage(<Books />)} />
                        <Route path="/books/:id" element={lazyPage(<BookDetails />)} />
                        <Route path="/books/authors/:id" element={lazyPage(<AuthorDetails />)} />

                        {/* Personal library */}

                        <Route path="/library" element={lazyPage(<Library />)} />

                    </Route>

                </Route>

            </Routes>
        </BrowserRouter>
    );
}

export default App;