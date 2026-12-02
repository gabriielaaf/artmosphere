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
        title: "Pop Artists",
        genre: "pop",
    },
    {
        title: "Rock Artists",
        genre: "rock",
    },
    {
        title: "Hip-Hop Artists",
        genre: "hip-hop",
    },
];

export default function Artists() {
    return (
        <MusicDiscovery
            category="artists"
            sections={sections}
            genres={genres}
            showReleasePeriod
        />
    );
}