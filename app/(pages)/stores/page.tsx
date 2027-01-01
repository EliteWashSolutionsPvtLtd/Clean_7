    // "use client";
// import { useState, useRef, useEffect } from "react";
// import Image from "next/image";
// import Link from "next/link";
// import { motion } from "framer-motion";
// import Navbar from "@/app/components/layout/Navbar";
// import Footer from "@/app/components/sections/Footer";
// import FilterModal from "@/app/components/ui/modals/FilterModal";

// import {
//   Search,
//   MapPin,
//   Clock,
//   Heart,
//   Star,
//   CheckCircle2,
//   Navigation,
//   Phone,
//   ChevronDown,
//   RotateCw,
//   SlidersHorizontal,
//   CalendarDays,
// } from "lucide-react";
// import styles from "./page.module.css";

// const stores = [
//   {
//     id: 1,
//     name: "Clean7 Meerut",
//     status: "OPEN NOW",
//     statusColor: "green",
//     rating: 4.8,
//     reviews: 238,
//     tags: ["Laundry", "Car Wash", "Home Care"],
//     address: "NH 58 Rohta Bypass Flyover Service Road Khadoli, Meerut",
//     distance: "2.3",
//     radius: "Serving 8 km radius",
//     pickupTime: "30-45 mins",
//     readyWithin: "24 hrs",
//     todaySlots: [
//       { label: "M", active: true },
//       { label: "A", active: true },
//       { label: "E", active: true },
//     ],
//     features: ["Free Pickup", "Express Service", "Verified Store"],
//     openHours: "8:00 AM - 8:00 PM",
//   },
// ];

// export default function StoresPage() {
//   const [activeModal, setActiveModal] = useState<string | null>(null);
//   const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
//   const [selectedCity, setSelectedCity] = useState("All Cities");
//   const [selectedServices, setSelectedServices] = useState<string[]>([]);
//   const [selectedAvailability, setSelectedAvailability] = useState("Open Now");
//   const [selectedDistance, setSelectedDistance] = useState("Within 10 km");
//   const [selectedSort, setSelectedSort] = useState("Nearest");

//   const cities = [
//     "All Cities",
//     "Noida",
//     "Indirapuram",
//     "Ghaziabad",
//     "Delhi",
//     "Gurgaon",
//   ];
//   const servicesList = ["Laundry", "Car Wash", "House Help"];
//   const distances = ["Within 5 km", "Within 10 km", "Within 20 km", "Anywhere"];
//   const sorts = ["Nearest", "Highest Rated", "Most Reviewed"];

//   const toggleService = (service: string) => {
//     setSelectedServices((prev) =>
//       prev.includes(service)
//         ? prev.filter((s) => s !== service)
//         : [...prev, service],
//     );
//   };

//   const desktopFiltersRef = useRef<HTMLDivElement>(null);
//   const mobileFiltersRef = useRef<HTMLDivElement>(null);

//   useEffect(() => {
//     const handleClickOutside = (e: MouseEvent) => {
//       const isOutsideDesktop =
//         !desktopFiltersRef.current ||
//         !desktopFiltersRef.current.contains(e.target as Node);
//       const isOutsideMobile =
//         !mobileFiltersRef.current ||
//         !mobileFiltersRef.current.contains(e.target as Node);

//       if (isOutsideDesktop && isOutsideMobile) {
//         setActiveModal(null);
//       }
//     };
//     document.addEventListener("mousedown", handleClickOutside);
//     return () => document.removeEventListener("mousedown", handleClickOutside);
//   }, [activeModal]);

//   const renderFilters = () => (
//     <>
//       {/* City Filter */}
//       <div
//         className={`${styles.filterDropdownWrapper} ${activeModal && activeModal !== "city" ? styles.blurred : ""}`}
//       >
//         <div
//           className={`${styles.filterItem} ${activeModal === "city" ? styles.filterItemActive : ""}`}
//           onClick={() => setActiveModal(activeModal === "city" ? null : "city")}
//         >
//           <div className={styles.filterLeft}>
//             <div className={styles.filterItemIcon}>
//               <MapPin size={18} />
//             </div>
//             <div className={styles.filterItemContent}>
//               <span className={styles.filterLabel}>City</span>
//               <span className={styles.filterValue}>{selectedCity}</span>
//             </div>
//           </div>
//           <ChevronDown
//             size={16}
//             className={`${styles.chevron} ${activeModal === "city" ? styles.chevronOpen : ""}`}
//           />
//         </div>
//         {activeModal === "city" && (
//           <div className={styles.filterDropdown}>
//             {cities.map((city) => (
//               <div
//                 key={city}
//                 className={`${styles.dropdownOption} ${selectedCity === city ? styles.dropdownOptionActive : ""}`}
//                 onClick={() => {
//                   setSelectedCity(city);
//                   setActiveModal(null);
//                 }}
//               >
//                 <span>{city}</span>
//                 {selectedCity === city && (
//                   <CheckCircle2 size={16} className={styles.dropdownCheck} />
//                 )}
//               </div>
//             ))}
//           </div>
//         )}
//       </div>

//       {/* Service Filter */}
//       <div
//         className={`${styles.filterDropdownWrapper} ${activeModal && activeModal !== "service" ? styles.blurred : ""}`}
//       >
//         <div
//           className={`${styles.filterItem} ${activeModal === "service" ? styles.filterItemActive : ""}`}
//           onClick={() =>
//             setActiveModal(activeModal === "service" ? null : "service")
//           }
//         >
//           <div className={styles.filterLeft}>
//             <div className={styles.filterItemIcon}>
//               <div className={styles.squaresIcon}>
//                 <span />
//                 <span />
//                 <span />
//                 <span />
//               </div>
//             </div>
//             <div className={styles.filterItemContent}>
//               <span className={styles.filterLabel}>Service</span>
//               <span className={styles.filterValue}>
//                 {selectedServices.length
//                   ? `${selectedServices.length} Selected`
//                   : "All Services"}
//               </span>
//             </div>
//           </div>
//           <ChevronDown
//             size={16}
//             className={`${styles.chevron} ${activeModal === "service" ? styles.chevronOpen : ""}`}
//           />
//         </div>
//         {activeModal === "service" && (
//           <div className={styles.filterDropdown}>
//             {servicesList.map((service) => (
//               <div
//                 key={service}
//                 className={`${styles.dropdownOption} ${selectedServices.includes(service) ? styles.dropdownOptionActive : ""}`}
//                 onClick={() => toggleService(service)}
//               >
//                 <span>{service}</span>
//                 {selectedServices.includes(service) && (
//                   <CheckCircle2 size={16} className={styles.dropdownCheck} />
//                 )}
//               </div>
//             ))}
//           </div>
//         )}
//       </div>

//       {/* Availability Filter */}
//       <div
//         className={`${styles.filterDropdownWrapper} ${activeModal && activeModal !== "availability" ? styles.blurred : ""}`}
//       >
//         <div
//           className={`${styles.filterItem} ${activeModal === "availability" ? styles.filterItemActive : ""}`}
//           onClick={() =>
//             setActiveModal(
//               activeModal === "availability" ? null : "availability",
//             )
//           }
//         >
//           <div className={styles.filterLeft}>
//             <div className={styles.filterItemIcon}>
//               <Clock size={18} />
//             </div>
//             <div className={styles.filterItemContent}>
//               <span className={styles.filterLabel}>Availability</span>
//               <span className={styles.filterValue}>{selectedAvailability}</span>
//             </div>
//           </div>
//           <ChevronDown
//             size={16}
//             className={`${styles.chevron} ${activeModal === "availability" ? styles.chevronOpen : ""}`}
//           />
//         </div>
//         {activeModal === "availability" && (
//           <div className={styles.filterDropdown}>
//             {["Open Now", "Any Time"].map((avail) => (
//               <div
//                 key={avail}
//                 className={`${styles.dropdownOption} ${selectedAvailability === avail ? styles.dropdownOptionActive : ""}`}
//                 onClick={() => {
//                   setSelectedAvailability(avail);
//                   setActiveModal(null);
//                 }}
//               >
//                 <span>{avail}</span>
//                 {selectedAvailability === avail && (
//                   <CheckCircle2 size={16} className={styles.dropdownCheck} />
//                 )}
//               </div>
//             ))}
//           </div>
//         )}
//       </div>

//       {/* Distance Filter */}
//       <div
//         className={`${styles.filterDropdownWrapper} ${activeModal && activeModal !== "distance" ? styles.blurred : ""}`}
//       >
//         <div
//           className={`${styles.filterItem} ${activeModal === "distance" ? styles.filterItemActive : ""}`}
//           onClick={() =>
//             setActiveModal(activeModal === "distance" ? null : "distance")
//           }
//         >
//           <div className={styles.filterLeft}>
//             <div className={styles.filterItemIcon}>
//               <MapPin size={18} />
//             </div>
//             <div className={styles.filterItemContent}>
//               <span className={styles.filterLabel}>Distance</span>
//               <span className={styles.filterValue}>{selectedDistance}</span>
//             </div>
//           </div>
//           <ChevronDown
//             size={16}
//             className={`${styles.chevron} ${activeModal === "distance" ? styles.chevronOpen : ""}`}
//           />
//         </div>
//         {activeModal === "distance" && (
//           <div className={`${styles.filterDropdown} ${styles.dropdownUp}`}>
//             {distances.map((distance) => (
//               <div
//                 key={distance}
//                 className={`${styles.dropdownOption} ${selectedDistance === distance ? styles.dropdownOptionActive : ""}`}
//                 onClick={() => {
//                   setSelectedDistance(distance);
//                   setActiveModal(null);
//                 }}
//               >
//                 <span>{distance}</span>
//                 {selectedDistance === distance && (
//                   <CheckCircle2 size={16} className={styles.dropdownCheck} />
//                 )}
//               </div>
//             ))}
//           </div>
//         )}
//       </div>

//       {/* Sort Filter */}
//       <div
//         className={`${styles.filterDropdownWrapper} ${activeModal && activeModal !== "sort" ? styles.blurred : ""}`}
//       >
//         <div
//           className={`${styles.filterItem} ${activeModal === "sort" ? styles.filterItemActive : ""}`}
//           onClick={() => setActiveModal(activeModal === "sort" ? null : "sort")}
//         >
//           <div className={styles.filterLeft}>
//             <div className={styles.filterItemIcon}>
//               <SlidersHorizontal size={18} />
//             </div>
//             <div className={styles.filterItemContent}>
//               <span className={styles.filterLabel}>Sort By</span>
//               <span className={styles.filterValue}>{selectedSort}</span>
//             </div>
//           </div>
//           <ChevronDown
//             size={16}
//             className={`${styles.chevron} ${activeModal === "sort" ? styles.chevronOpen : ""}`}
//           />
//         </div>
//         {activeModal === "sort" && (
//           <div className={`${styles.filterDropdown} ${styles.dropdownUp}`}>
//             {sorts.map((sort) => (
//               <div
//                 key={sort}
//                 className={`${styles.dropdownOption} ${selectedSort === sort ? styles.dropdownOptionActive : ""}`}
//                 onClick={() => {
//                   setSelectedSort(sort);
//                   setActiveModal(null);
//                 }}
//               >
//                 <span>{sort}</span>
//                 {selectedSort === sort && (
//                   <CheckCircle2 size={16} className={styles.dropdownCheck} />
//                 )}
//               </div>
//             ))}
//           </div>
//         )}
//       </div>
//     </>
//   );

//   return (
//     <div className="bg-[var(--ground)] min-h-screen text-[var(--ink)]">
//       <Navbar />
//       <div className={styles.container}>
//         <div className={styles.topSection}>
//           {/* Header Section */}
//           <motion.div
//             initial={{ opacity: 0, y: 20 }}
//             animate={{ opacity: 1, y: 0 }}
//             transition={{ duration: 0.5 }}
//             className={styles.header}
//           >
//             <div className={styles.badge}>OUR STORES</div>
//             <h1 className={styles.title}>
//               Find a Clean7
//               <br />
//               Store <span className={styles.highlight}>Near You</span>
//             </h1>
//             <p className={styles.subtitle}>
//               Premium laundry, car wash, and home care services
//               <br />
//               available at 28+ locations. Find the nearest store and
//               <br />
//               experience the Clean7 difference.
//             </p>

//             <div className={styles.searchContainer}>
//               <div className={styles.searchWrapper}>
//                 <Search className={styles.searchIcon} size={20} />
//                 <input
//                   type="text"
//                   className={styles.searchInput}
//                   placeholder="Search by city, locality or pincode..."
//                 />
//               </div>
//               <button
//                 type="button"
//                 className={styles.mobileFilterBtn}
//                 onClick={() => setIsMobileFilterOpen(true)}
//               >
//                 <SlidersHorizontal size={20} />
//               </button>
//             </div>
//           </motion.div>

//           {/* Filters Section */}
//           <motion.div
//             initial={{ opacity: 0, y: 20 }}
//             animate={{ opacity: 1, y: 0 }}
//             transition={{ duration: 0.5, delay: 0.2 }}
//             className={styles.filtersGrid}
//             ref={desktopFiltersRef}
//           >
//             {renderFilters()}
//           </motion.div>
//         </div>

//         {/* List Header */}
//         <motion.div
//           initial={{ opacity: 0 }}
//           animate={{ opacity: 1 }}
//           transition={{ duration: 0.5, delay: 0.4 }}
//           className={styles.listHeader}
//         >
//           <div className={styles.showingText}>
//             Showing{" "}
//             <span className={styles.highlightText}>{stores.length}</span> Store
//             {stores.length !== 1 ? "s" : ""}
//           </div>
//           <button className={styles.clearAllBtn}>
//             <RotateCw size={14} /> Clear All
//           </button>
//         </motion.div>

//         {/* Grid */}
//         <motion.div
//           initial={{ opacity: 0, y: 20 }}
//           animate={{ opacity: 1, y: 0 }}
//           transition={{ duration: 0.5, delay: 0.6 }}
//           className={styles.grid}
//         >
//           {stores.map((store) => (
//             <div key={store.id} className={styles.card}>
//               {/* Card Image Wrapper */}
//               <div className={styles.cardImageWrapper}>
//                 <div
//                   className={`${styles.statusBadge} ${
//                     store.statusColor === "green"
//                       ? styles.statusGreen
//                       : styles.statusRed
//                   }`}
//                 >
//                   {store.status}
//                 </div>
//                 <Image
//                   src="/images/franchise/store.png"
//                   alt={store.name}
//                   fill
//                   className={styles.cardImage}
//                 />
//               </div>

//               {/* Card Content */}
//               <div className={styles.cardContent}>
//                 <div className={styles.cardHeader}>
//                   <h3 className={styles.storeName}>{store.name}</h3>
//                   <button className={styles.favBtn}>
//                     <Heart size={20} />
//                   </button>
//                 </div>

//                 <div className={styles.ratingRow}>
//                   <Star
//                     className={styles.starIcon}
//                     size={14}
//                     fill="currentColor"
//                   />
//                   <span className={styles.rating}>{store.rating}</span>
//                   <span className={styles.reviews}>
//                     ({store.reviews} reviews)
//                   </span>
//                 </div>

//                 <div className={styles.tagsRow}>
//                   {store.tags.map((tag, i) => (
//                     <span key={i} className={styles.tag}>
//                       {tag}
//                     </span>
//                   ))}
//                 </div>

//                 <div className={styles.locationRow}>
//                   <MapPin className={styles.locIcon} size={16} />
//                   <div className={styles.locDetails}>
//                     <p className={styles.address}>{store.address}</p>
//                     <p className={styles.distanceInfo}>{store.radius}</p>
//                   </div>
//                 </div>

//                 {/* Time Info Grid */}
//                 <div className={styles.timeInfoGrid}>
//                   {store.status === "OPEN NOW" ? (
//                     <>
//                       <div className={styles.timeInfoItem}>
//                         <Clock size={16} className={styles.timeIcon} />
//                         <div className={styles.timeInfoContent}>
//                           <span className={styles.timeInfoLabel}>
//                             Pickup in
//                           </span>
//                           <span className={styles.timeInfoVal}>
//                             {store.pickupTime}
//                           </span>
//                         </div>
//                       </div>
//                       <div className={styles.timeInfoItem}>
//                         <CalendarDays size={16} className={styles.timeIcon} />
//                         <div className={styles.timeInfoContent}>
//                           <span className={styles.timeInfoLabel}>
//                             Ready within
//                           </span>
//                           <span className={styles.timeInfoVal}>
//                             {store.readyWithin}
//                           </span>
//                         </div>
//                       </div>
//                     </>
//                   ) : (
//                     <>
//                       <div className={styles.timeInfoItem}>
//                         <CalendarDays size={16} className={styles.timeIcon} />
//                         <div className={styles.timeInfoContent}>
//                           <span className={styles.timeInfoLabel}>
//                             Ready within
//                           </span>
//                           <span className={styles.timeInfoVal}>
//                             {store.readyWithin}
//                           </span>
//                         </div>
//                       </div>

//                       <div className={styles.timeInfoItem}>
//                         <div className={styles.timeInfoContent}>
//                           <span className={styles.timeInfoLabel}>Open</span>
//                           <span className={styles.timeInfoVal}>
//                             {store.openHours}
//                           </span>
//                         </div>
//                       </div>
//                     </>
//                   )}
//                 </div>

//                 {/* Actions Row */}
//                 <div className={styles.actionsRow}>
//                   <Link
//                     href="/pricing"
//                     className={styles.btnPrimary}
//                     style={{ textDecoration: "none" }}
//                   >
//                     Check Pricing
//                     <svg
//                       width="14"
//                       height="14"
//                       viewBox="0 0 24 24"
//                       fill="none"
//                       stroke="currentColor"
//                       strokeWidth="2"
//                       strokeLinecap="round"
//                       strokeLinejoin="round"
//                     >
//                       <path d="M5 12h14M12 5l7 7-7 7" />
//                     </svg>
//                   </Link>
//                   <button className={styles.btnOutline}>
//                     <Navigation size={14} /> Get Directions
//                   </button>
//                   <a
//                     href="tel:7078497263"
//                     className={styles.btnOutline}
//                     style={{
//                       textDecoration: "none",
//                       display: "flex",
//                       alignItems: "center",
//                       justifyContent: "center",
//                     }}
//                   >
//                     <Phone size={14} /> Call Store
//                   </a>
//                 </div>
//               </div>
//             </div>
//           ))}
//         </motion.div>
//       </div>

//       <FilterModal
//         isOpen={isMobileFilterOpen}
//         onClose={() => setIsMobileFilterOpen(false)}
//         title="Filters"
//       >
//         <div className={styles.mobileFiltersContainer} ref={mobileFiltersRef}>
//           {renderFilters()}
//         </div>
//       </FilterModal>

//       <Footer />
//     </div>
//   );
// }



"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import Navbar from "@/app/components/layout/Navbar";
import Footer from "@/app/components/sections/Footer";
import FilterModal from "@/app/components/ui/modals/FilterModal";

import {
  Search,
  MapPin,
  Clock,
  Heart,
  Star,
  CheckCircle2,
  Navigation,
  Phone,
  ChevronDown,
  RotateCw,
  SlidersHorizontal,
  CalendarDays,
} from "lucide-react";
import styles from "./page.module.css";
import {
  useGetStoresQuery,
  type Store,
  type StoresArgs,
} from "@/redux/api/storeApi";

const ANY_CITY = "All Cities";
const FALLBACK_PHONE = "7078497263";
const FALLBACK_IMAGE = "/images/franchise/store.png";

const availabilityParams: Record<string, StoresArgs["availability"]> = {
  "Any Time": undefined,
  "Open Now": "open",
  Morning: "morning",
  Afternoon: "afternoon",
  Evening: "evening",
};

const distanceLimits: Record<string, number | undefined> = {
  "Within 5 km": 5,
  "Within 10 km": 10,
  "Within 20 km": 20,
  Anywhere: undefined,
};

/** Unique values, ignoring case, in alphabetical order. */
const unique = (values: string[]) =>
  [...new Map(values.filter(Boolean).map((v) => [v.toLowerCase(), v])).values()].sort(
    (a, b) => a.localeCompare(b),
  );

// numbers can contain spaces, e.g. "73792 56738"
const telFor = (store: Store) =>
  `tel:${(store.phone || store.phoneNumber || FALLBACK_PHONE).replace(/[^\d+]/g, "")}`;

const servicesOf = (store: Store) => store.services ?? store.tags ?? [];

const hasService = (store: Store, service: string) =>
  servicesOf(store).some((s) => s.toLowerCase() === service.toLowerCase());

// directionsUrl is "" for stores without coordinates → search by address instead
const directionsFor = (store: Store) =>
  store.directionsUrl ||
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${store.name}, ${store.address}`)}`;

// lower case with single spaces, so "civil line" matches "Civil  line"
const normalise = (value: string) =>
  value.toLowerCase().replace(/\s+/g, " ").trim();

// same fields the API's `search` covers: name, city, state, address, pincode
const matchesSearch = (store: Store, term: string) =>
  [store.name, store.city, store.state, store.address, store.postalCode].some(
    (field) => normalise(field ?? "").includes(term),
  );

const matchesAvailability = (
  store: Store,
  availability: StoresArgs["availability"],
) => {
  if (!availability) return true;
  if (availability === "open") return store.status === "OPEN NOW";
  const label = availability[0].toUpperCase(); // M, A or E
  return !!store.todaySlots?.some((s) => s.label === label && s.active);
};

export default function StoresPage() {
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState(ANY_CITY);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [selectedAvailability, setSelectedAvailability] = useState("Any Time");
  const [selectedDistance, setSelectedDistance] = useState("Anywhere");
  const [selectedSort, setSelectedSort] = useState("Nearest");
  const [searchQuery, setSearchQuery] = useState("");

  // Visitor's coordinates, for distance and "nearest" sorting
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationFailed, setLocationFailed] = useState(false);

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      queueMicrotask(() => setLocationFailed(true));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        setCoords({ lat: c.latitude, lng: c.longitude });
        setLocationFailed(false);
      },
      () => setLocationFailed(true),
      { timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  useEffect(() => {
    locate();
  }, [locate]);

  // Wait for a pause in typing before calling the API
  const [search, setSearch] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setSearch(searchQuery.trim()), 400);
    return () => clearTimeout(id);
  }, [searchQuery]);

  const maxDistanceKm = distanceLimits[selectedDistance];
  const query: StoresArgs = {
    city: selectedCity === ANY_CITY ? undefined : selectedCity,
    // the API takes one service; the rest are matched below
    service: selectedServices[0],
    availability: availabilityParams[selectedAvailability],
    search: search || undefined,
    sort:
      selectedSort === "Highest Rated"
        ? "rating"
        : selectedSort === "Nearest" && coords
          ? "nearest"
          : undefined,
    ...(coords && { ...coords, maxDistanceKm }),
  };

  // currentData (not data) so the previous filter's stores are never shown
  const { currentData, isFetching, isError, refetch } = useGetStoresQuery(query);
  // Unfiltered list: fills the City and Service dropdowns
  const { data: allStores = [] } = useGetStoresQuery();

  const cities = [ANY_CITY, ...unique(allStores.map((s) => s.city))];
  const servicesList = unique(allStores.flatMap(servicesOf));
  const distances = Object.keys(distanceLimits);
  // The API has no "most reviewed" sort, so offer it only if counts are returned
  const sorts = allStores.some((s) => (s.reviews ?? 0) > 0)
    ? ["Nearest", "Highest Rated", "Most Reviewed"]
    : ["Nearest", "Highest Rated"];

  // Every selected filter is also checked here, so a card that doesn't match
  // is never shown
  const filteredStores = (currentData ?? []).filter(
    (store) =>
      (selectedCity === ANY_CITY ||
        store.city.toLowerCase() === selectedCity.toLowerCase()) &&
      selectedServices.every((s) => hasService(store, s)) &&
      matchesSearch(store, normalise(searchQuery)) &&
      matchesAvailability(store, availabilityParams[selectedAvailability]) &&
      (maxDistanceKm === undefined ||
        (store.distance != null && store.distance <= maxDistanceKm)),
  );
  if (selectedSort === "Nearest") {
    // stores without a distance go last
    filteredStores.sort(
      (a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity) || 0,
    );
  } else if (selectedSort === "Highest Rated") {
    filteredStores.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  } else if (selectedSort === "Most Reviewed") {
    filteredStores.sort((a, b) => (b.reviews ?? 0) - (a.reviews ?? 0));
  }

  const needsLocation =
    !coords &&
    locationFailed &&
    (maxDistanceKm !== undefined || selectedSort === "Nearest");

  const clearAll = () => {
    setSelectedCity(ANY_CITY);
    setSelectedServices([]);
    setSelectedAvailability("Any Time");
    setSelectedDistance("Anywhere");
    setSelectedSort("Nearest");
    setSearchQuery("");
    setSearch("");
    setActiveModal(null);
  };

  const toggleService = (service: string) => {
    setSelectedServices((prev) =>
      prev.includes(service)
        ? prev.filter((s) => s !== service)
        : [...prev, service],
    );
  };

  const desktopFiltersRef = useRef<HTMLDivElement>(null);
  const mobileFiltersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const isOutsideDesktop =
        !desktopFiltersRef.current ||
        !desktopFiltersRef.current.contains(e.target as Node);
      const isOutsideMobile =
        !mobileFiltersRef.current ||
        !mobileFiltersRef.current.contains(e.target as Node);

      if (isOutsideDesktop && isOutsideMobile) {
        setActiveModal(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [activeModal]);

  const renderFilters = () => (
    <>
      {/* City Filter */}
      <div
        className={`${styles.filterDropdownWrapper} ${activeModal && activeModal !== "city" ? styles.blurred : ""}`}
      >
        <div
          className={`${styles.filterItem} ${activeModal === "city" ? styles.filterItemActive : ""}`}
          onClick={() => setActiveModal(activeModal === "city" ? null : "city")}
        >
          <div className={styles.filterLeft}>
            <div className={styles.filterItemIcon}>
              <MapPin size={18} />
            </div>
            <div className={styles.filterItemContent}>
              <span className={styles.filterLabel}>City</span>
              <span className={styles.filterValue}>{selectedCity}</span>
            </div>
          </div>
          <ChevronDown
            size={16}
            className={`${styles.chevron} ${activeModal === "city" ? styles.chevronOpen : ""}`}
          />
        </div>
        {activeModal === "city" && (
          <div className={styles.filterDropdown}>
            {cities.map((city) => (
              <div
                key={city}
                className={`${styles.dropdownOption} ${selectedCity === city ? styles.dropdownOptionActive : ""}`}
                onClick={() => {
                  setSelectedCity(city);
                  setActiveModal(null);
                }}
              >
                <span>{city}</span>
                {selectedCity === city && (
                  <CheckCircle2 size={16} className={styles.dropdownCheck} />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Service Filter */}
      <div
        className={`${styles.filterDropdownWrapper} ${activeModal && activeModal !== "service" ? styles.blurred : ""}`}
      >
        <div
          className={`${styles.filterItem} ${activeModal === "service" ? styles.filterItemActive : ""}`}
          onClick={() =>
            setActiveModal(activeModal === "service" ? null : "service")
          }
        >
          <div className={styles.filterLeft}>
            <div className={styles.filterItemIcon}>
              <div className={styles.squaresIcon}>
                <span />
                <span />
                <span />
                <span />
              </div>
            </div>
            <div className={styles.filterItemContent}>
              <span className={styles.filterLabel}>Service</span>
              <span className={styles.filterValue}>
                {selectedServices.length
                  ? `${selectedServices.length} Selected`
                  : "All Services"}
              </span>
            </div>
          </div>
          <ChevronDown
            size={16}
            className={`${styles.chevron} ${activeModal === "service" ? styles.chevronOpen : ""}`}
          />
        </div>
        {activeModal === "service" && (
          <div className={styles.filterDropdown}>
            {servicesList.map((service) => (
              <div
                key={service}
                className={`${styles.dropdownOption} ${selectedServices.includes(service) ? styles.dropdownOptionActive : ""}`}
                onClick={() => toggleService(service)}
              >
                <span>{service}</span>
                {selectedServices.includes(service) && (
                  <CheckCircle2 size={16} className={styles.dropdownCheck} />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Availability Filter */}
      <div
        className={`${styles.filterDropdownWrapper} ${activeModal && activeModal !== "availability" ? styles.blurred : ""}`}
      >
        <div
          className={`${styles.filterItem} ${activeModal === "availability" ? styles.filterItemActive : ""}`}
          onClick={() =>
            setActiveModal(
              activeModal === "availability" ? null : "availability",
            )
          }
        >
          <div className={styles.filterLeft}>
            <div className={styles.filterItemIcon}>
              <Clock size={18} />
            </div>
            <div className={styles.filterItemContent}>
              <span className={styles.filterLabel}>Availability</span>
              <span className={styles.filterValue}>{selectedAvailability}</span>
            </div>
          </div>
          <ChevronDown
            size={16}
            className={`${styles.chevron} ${activeModal === "availability" ? styles.chevronOpen : ""}`}
          />
        </div>
        {activeModal === "availability" && (
          <div className={styles.filterDropdown}>
            {Object.keys(availabilityParams).map((avail) => (
              <div
                key={avail}
                className={`${styles.dropdownOption} ${selectedAvailability === avail ? styles.dropdownOptionActive : ""}`}
                onClick={() => {
                  setSelectedAvailability(avail);
                  setActiveModal(null);
                }}
              >
                <span>{avail}</span>
                {selectedAvailability === avail && (
                  <CheckCircle2 size={16} className={styles.dropdownCheck} />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Distance Filter */}
      <div
        className={`${styles.filterDropdownWrapper} ${activeModal && activeModal !== "distance" ? styles.blurred : ""}`}
      >
        <div
          className={`${styles.filterItem} ${activeModal === "distance" ? styles.filterItemActive : ""}`}
          onClick={() =>
            setActiveModal(activeModal === "distance" ? null : "distance")
          }
        >
          <div className={styles.filterLeft}>
            <div className={styles.filterItemIcon}>
              <MapPin size={18} />
            </div>
            <div className={styles.filterItemContent}>
              <span className={styles.filterLabel}>Distance</span>
              <span className={styles.filterValue}>{selectedDistance}</span>
            </div>
          </div>
          <ChevronDown
            size={16}
            className={`${styles.chevron} ${activeModal === "distance" ? styles.chevronOpen : ""}`}
          />
        </div>
        {activeModal === "distance" && (
          <div className={`${styles.filterDropdown} ${styles.dropdownUp}`}>
            {distances.map((distance) => (
              <div
                key={distance}
                className={`${styles.dropdownOption} ${selectedDistance === distance ? styles.dropdownOptionActive : ""}`}
                onClick={() => {
                  setSelectedDistance(distance);
                  if (!coords) locate();
                  setActiveModal(null);
                }}
              >
                <span>{distance}</span>
                {selectedDistance === distance && (
                  <CheckCircle2 size={16} className={styles.dropdownCheck} />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sort Filter */}
      <div
        className={`${styles.filterDropdownWrapper} ${activeModal && activeModal !== "sort" ? styles.blurred : ""}`}
      >
        <div
          className={`${styles.filterItem} ${activeModal === "sort" ? styles.filterItemActive : ""}`}
          onClick={() => setActiveModal(activeModal === "sort" ? null : "sort")}
        >
          <div className={styles.filterLeft}>
            <div className={styles.filterItemIcon}>
              <SlidersHorizontal size={18} />
            </div>
            <div className={styles.filterItemContent}>
              <span className={styles.filterLabel}>Sort By</span>
              <span className={styles.filterValue}>{selectedSort}</span>
            </div>
          </div>
          <ChevronDown
            size={16}
            className={`${styles.chevron} ${activeModal === "sort" ? styles.chevronOpen : ""}`}
          />
        </div>
        {activeModal === "sort" && (
          <div className={`${styles.filterDropdown} ${styles.dropdownUp}`}>
            {sorts.map((sort) => (
              <div
                key={sort}
                className={`${styles.dropdownOption} ${selectedSort === sort ? styles.dropdownOptionActive : ""}`}
                onClick={() => {
                  setSelectedSort(sort);
                  if (sort === "Nearest" && !coords) locate();
                  setActiveModal(null);
                }}
              >
                <span>{sort}</span>
                {selectedSort === sort && (
                  <CheckCircle2 size={16} className={styles.dropdownCheck} />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="bg-[var(--ground)] min-h-screen text-[var(--ink)]">
      <Navbar />
      <div className={styles.container}>
        <div className={styles.topSection}>
          {/* Header Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className={styles.header}
          >
            <div className={styles.badge}>OUR STORES</div>
            <h1 className={styles.title}>
              Find a Clean7
              <br />
              Store <span className={styles.highlight}>Near You</span>
            </h1>
            <p className={styles.subtitle}>
              Premium laundry, car wash, and home care services
              <br />
              available at 28+ locations. Find the nearest store and
              <br />
              experience the Clean7 difference.
            </p>

            <div className={styles.searchContainer}>
              <div className={styles.searchWrapper}>
                <Search className={styles.searchIcon} size={20} />
                <input
                  type="text"
                  className={styles.searchInput}
                  placeholder="Search by city, locality or pincode..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <button
                type="button"
                className={styles.mobileFilterBtn}
                onClick={() => setIsMobileFilterOpen(true)}
              >
                <SlidersHorizontal size={20} />
              </button>
            </div>
          </motion.div>

          {/* Filters Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className={styles.filtersGrid}
            ref={desktopFiltersRef}
          >
            {renderFilters()}
          </motion.div>
        </div>

        {/* List Header */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className={styles.listHeader}
        >
          <div className={styles.showingText} aria-live="polite">
            {isFetching ? (
              "Loading stores…"
            ) : isError ? (
              "Stores unavailable"
            ) : (
              <>
                Showing{" "}
                <span className={styles.highlightText}>{filteredStores.length}</span>{" "}
                Store{filteredStores.length !== 1 ? "s" : ""}
              </>
            )}
          </div>
          <button type="button" className={styles.clearAllBtn} onClick={clearAll}>
            <RotateCw size={14} /> Clear All
          </button>
        </motion.div>

        {/* Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
          className={styles.grid}
        >
          {needsLocation && (
            <div style={{ gridColumn: "1 / -1", opacity: 0.7, fontSize: "0.9rem" }}>
              Allow location access to{" "}
              {maxDistanceKm === undefined ? "sort" : "filter"} stores by
              distance.{" "}
              <button type="button" onClick={locate} style={{ textDecoration: "underline" }}>
                Try again
              </button>
            </div>
          )}
          {isError && !isFetching && (
            <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "48px 16px", opacity: 0.7 }}>
              We couldn&apos;t load stores.{" "}
              <button type="button" onClick={refetch} style={{ textDecoration: "underline" }}>
                Try again
              </button>
            </div>
          )}
          {!isError && !isFetching && filteredStores.length === 0 && (
            <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "48px 16px", opacity: 0.7 }}>
              No stores match your filters.{" "}
              <button type="button" onClick={clearAll} style={{ textDecoration: "underline" }}>
                Clear all
              </button>
            </div>
          )}
          {!isError && filteredStores.map((store) => (
            <div key={store.id} className={styles.card}>
              {/* Card Image Wrapper */}
              <div className={styles.cardImageWrapper}>
                {store.status && (
                  <div
                    className={`${styles.statusBadge} ${
                      store.statusColor === "green"
                        ? styles.statusGreen
                        : styles.statusRed
                    }`}
                  >
                    {store.status}
                  </div>
                )}
                <Image
                  src={store.imageUrl || FALLBACK_IMAGE}
                  unoptimized={!!store.imageUrl?.startsWith("http")}
                  alt={store.name}
                  fill
                  className={styles.cardImage}
                />
              </div>

              {/* Card Content */}
              <div className={styles.cardContent}>
                <div className={styles.cardHeader}>
                  <h3 className={styles.storeName}>{store.name}</h3>
                  <button type="button" disabled aria-disabled="true" title="Coming soon" className={styles.favBtn} style={{ opacity: 0.5, cursor: "not-allowed" }}>
                    <Heart size={20} />
                  </button>
                </div>

                {store.rating != null && (
                  <div className={styles.ratingRow}>
                    <Star
                      className={styles.starIcon}
                      size={14}
                      fill="currentColor"
                    />
                    <span className={styles.rating}>{store.rating}</span>
                    {!!store.reviews && (
                      <span className={styles.reviews}>
                        ({store.reviews} reviews)
                      </span>
                    )}
                  </div>
                )}

                <div className={styles.tagsRow}>
                  {servicesOf(store).map((tag) => (
                    <span key={tag} className={styles.tag}>
                      {tag}
                    </span>
                  ))}
                </div>

                <div className={styles.locationRow}>
                  <MapPin className={styles.locIcon} size={16} />
                  <div className={styles.locDetails}>
                    <p className={styles.address}>{store.address}</p>
                    <p className={styles.distanceInfo}>
                      {[
                        store.distance != null &&
                          `${store.distance.toFixed(1)} km away`,
                        store.radius,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </div>

                {store.phone && (
                  <div className={styles.locationRow}>
                    <Phone className={styles.locIcon} size={16} />
                    <a href={telFor(store)} className={styles.address}>
                      {store.phone}
                    </a>
                  </div>
                )}

                {!!store.features?.length && (
                  <div className={styles.featuresRow}>
                    {store.features.map((feature) => (
                      <span key={feature} className={styles.featureItem}>
                        <CheckCircle2 size={14} /> {feature}
                      </span>
                    ))}
                  </div>
                )}

                {/* Time Info Grid */}
                {(!!store.todaySlots?.length ||
                  store.openHours ||
                  store.pickupTime ||
                  store.readyWithin) && (
                  <div className={styles.timeInfoGrid}>
                    {store.pickupTime && (
                      <div className={styles.timeInfoItem}>
                        <Clock size={16} className={styles.timeIcon} />
                        <div className={styles.timeInfoContent}>
                          <span className={styles.timeInfoLabel}>Pickup in</span>
                          <span className={styles.timeInfoVal}>
                            {store.pickupTime}
                          </span>
                        </div>
                      </div>
                    )}
                    {store.readyWithin && (
                      <div className={styles.timeInfoItem}>
                        <CalendarDays size={16} className={styles.timeIcon} />
                        <div className={styles.timeInfoContent}>
                          <span className={styles.timeInfoLabel}>Ready within</span>
                          <span className={styles.timeInfoVal}>
                            {store.readyWithin}
                          </span>
                        </div>
                      </div>
                    )}
                    {!!store.todaySlots?.length && (
                      <div className={styles.timeInfoItem}>
                        <CalendarDays size={16} className={styles.timeIcon} />
                        <div className={styles.timeInfoContent}>
                          <span className={styles.timeInfoLabel}>
                            Today&apos;s slots
                          </span>
                          <div className={styles.slotsRow}>
                            {store.todaySlots.map((slot) => (
                              <span
                                key={slot.label}
                                title={slot.active ? "Available" : "Unavailable"}
                                className={`${styles.slotDot} ${slot.active ? styles.slotActive : styles.slotInactive}`}
                              >
                                {slot.label}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                    {store.openHours && (
                      <div className={styles.timeInfoItem}>
                        <Clock size={16} className={styles.timeIcon} />
                        <div className={styles.timeInfoContent}>
                          <span className={styles.timeInfoLabel}>Open</span>
                          <span className={styles.timeInfoVal}>
                            {store.openHours}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Actions Row */}
                <div className={styles.actionsRow}>
                  <Link
                    href="/pricing"
                    className={styles.btnPrimary}
                    style={{ textDecoration: "none" }}
                  >
                    Check Pricing
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </Link>
                  <a
                    href={directionsFor(store)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.btnOutline}
                    style={{
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Navigation size={14} /> Get Directions
                  </a>
                  <a
                    href={telFor(store)}
                    className={styles.btnOutline}
                    style={{
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Phone size={14} /> Call Store
                  </a>
                </div>
              </div>
            </div>
          ))}
        </motion.div>
      </div>

      <FilterModal
        isOpen={isMobileFilterOpen}
        onClose={() => setIsMobileFilterOpen(false)}
        title="Filters"
      >
        <div className={styles.mobileFiltersContainer} ref={mobileFiltersRef}>
          {renderFilters()}
        </div>
      </FilterModal>

      <Footer />
    </div>
  );
}