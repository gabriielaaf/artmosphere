import MusicDiscovery from "../components/MusicDiscovery";

const genres = [
    { value: "pop", label: "Pop" },
    { value: "rock", label: "Rock" },
    { value: "hip-hop", label: "Hip-Hop" },
    { value: "indie", label: "Indie" },
    { value: "jazz", label: "Jazz" },
    { value: "electronic", label: "Electronic" },
    { value: "classical", label: "Classical" },
    { value: "metal", label: "Metal" },
    { value: "r&b", label: "R&B" },
    { value: "portuguese pop", label: "Portuguese Pop" },
    { value: "fado", label: "Fado" },
];

const sections = [
    {
        title: "Pop Tracks",
        genre: "pop",
    },
    {
        title: "Rock Tracks",
        genre: "rock",
    },
    {
        title: "Hip-Hop Tracks",
        genre: "hip-hop",
    },
    {
        title: "Indie Tracks",
        genre: "indie",
    },
];

export default function Tracks() {
    return (
        <MusicDiscovery
            category="tracks"
            sections={sections}
            genres={genres}
            showArtistFilter
            showReleasePeriod
        />
    );
}