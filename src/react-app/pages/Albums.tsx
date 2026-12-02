import MusicDiscovery from "../components/MusicDiscovery";

const sections = [
    {
        title: "New Releases",
        releasePeriod: "new",
    },
    {
        title: "Albums from the 2020s",
        releasePeriod: "2020-2029",
    },
    {
        title: "Albums from the 2010s",
        releasePeriod: "2010-2019",
    },
    {
        title: "Albums from the 2000s",
        releasePeriod: "2000-2009",
    },
];

export default function Albums() {
    return (
        <MusicDiscovery
            category="albums"
            sections={sections}
            showArtistFilter
            showReleasePeriod
            showNewReleases
        />
    );
}