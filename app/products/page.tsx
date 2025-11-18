"use client"

import { useState, useEffect } from "react"
function RatingSuccessPopup({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 backdrop-blur-sm bg-black/30" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 animate-in fade-in zoom-in duration-300 border border-green-200 flex flex-col items-center">
        <svg className="w-16 h-16 text-green-500 mb-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
        <h2 className="text-2xl font-bold text-green-700 mb-2">Rating Submitted!</h2>
        <p className="text-gray-700 mb-4">Your rating was submitted successfully.</p>
        <button onClick={onClose} className="bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-2 rounded-full shadow">OK</button>
      </div>
    </div>
  );
}
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Star, User, ChevronDown, LogOut, Settings } from "lucide-react"
import UserSidebar from "@/components/user/user-sidebar"
import RatingModal from "@/components/products/rating-modal"
import { useAuth } from "@/lib/auth-context"
import { useUsers } from "@/lib/user-context"
import { useProducts } from "@/lib/products-context"
import { useRatings } from "@/lib/rating-context"
import Popup from "@/components/luckydrawPopup"

export default function ProductsPage() {
  const { user } = useAuth()
  const { products, fetchProducts, fetchProductById  } = useProducts()
  const { submitRating, getUserRatings } = useRatings()
  const { fetchRemainingAttempts, refreshLocalStorage } = useUsers()

  const router = useRouter()

  const [isChecking, setIsChecking] = useState(true)
  const [remaining, setRemaining] = useState(0)
  const [selectedProduct, setSelectedProduct] = useState<any>(null)
  const [showRatingModal, setShowRatingModal] = useState(false)
  const [userRatings, setUserRatings] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showLuckyDrawPopup, setShowLuckyDrawPopup] = useState(false)
  const [showRatingSuccess, setShowRatingSuccess] = useState(false)
  const [showAlreadyRatedPopup, setShowAlreadyRatedPopup] = useState(false)
  const [userName, setUserName] = useState("User")
  const [userEmail, setUserEmail] = useState("")
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [selectedRating, setSelectedRating] = useState<number | null>(null)
  const [incomePerRating, setIncomePerRating] = useState("")
  const [luckyDrawData, setLuckyDrawData] = useState<{
    fullName: string;
    email: string;
    luckydrawStatus: string;
    luckyProduct: { name: string; imageUrl: string; income: number } | null;
    topgradeStatus: string;
  } | null>(null);  


  // ✅ Fetch Lucky Draw Status
  const fetchLuckyDrawStatus = async () => {
  try {
    const user = localStorage.getItem("user");
    const userID = user ? JSON.parse(user).id : null;

    const token = localStorage.getItem("token");
    if (!token || !userID) return;

    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/user/luckydraw`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.ok) {
      const data = await res.json();
      console.log("Lucky Draw Data:", data);

      setLuckyDrawData(data); // ✅ save to state

      if (data.luckydrawStatus === "active" || data.topgradeStatus === "active") {
        setShowLuckyDrawPopup(true);
      } else {
        setShowLuckyDrawPopup(false);
      }
    }

    //     // 🔥 fetch updated lucky draw status IMMEDIATELY
    // await fetchLuckyDrawStatus();
  } catch (err) {
    console.error("Error checking lucky draw:", err);
  }
};


  // ✅ Refetch Lucky Draw status dynamically when remaining changes
  useEffect(() => {
    console.log("lucky order use effect runned ")
      fetchLuckyDrawStatus()
  }, [remaining]) // when remaining updates, check again


// checks every 10 seconds
//   useEffect(() => {
//   fetchLuckyDrawStatus();

//   const interval = setInterval(() => {
//     fetchLuckyDrawStatus();
//   }, 10000); // Check every 10 seconds

//   return () => clearInterval(interval);
// }, []);


    // 💰 Random earning per ad rating
  const getIncomePerRating = (planName: string) => {
    // console.log("income rating : :", planName)
    const plans: any = {
      Starter: [15, 15],
      Basic: [45, 45],
      Beginner: [75, 75],
      Advanced: [150, 150],
      Professional: [225, 225],
      Premium: [300, 300],
    }

    const range = plans[planName]
    if (!range) return "$0.00"

    const [min, max] = range
    const randomDailyEarning = Math.random() * (max - min) + min
    const perAdEarning = randomDailyEarning / 30
    return `$${perAdEarning.toFixed(2)}`
  }

  // ✅ Initialize Data
  useEffect(() => {
    const init = async () => {
      try {
        const storedUser = localStorage.getItem("user")
        if (!storedUser) {
          router.push("/")
          return
        }

        const parsedUser = JSON.parse(storedUser)
        if (parsedUser.role !== "user") {
          router.push("/")
          return
        }

        setUserName(parsedUser.name || "User")
        setUserEmail(parsedUser.email || "")
        setRemaining(parsedUser.remaining || 0)

        // Fetch user ratings
        const ratings = await getUserRatings()
        // console.log("🔍 All user ratings received:", ratings)
        // console.log("🔍 Number of ratings:", ratings.length)
        setUserRatings(ratings)

        // Fetch Lucky Draw status
        await fetchLuckyDrawStatus()

        setIsChecking(false)
      } catch (err) {
        console.error("Error initializing:", err)
        router.push("/")
      }
    }

    init()
  }, [router, getUserRatings])


  useEffect(() => {
    setIncomePerRating(getIncomePerRating(user?.plan || "Starter"))
  }, [user?.plan])


// useEffect(() => {
//   fetchProductById().then(product => {
//     if (product) {
//       console.log("Product details:", product);
//     } else {
//       console.log("Product not found");
//     }
//   }).catch(err => console.error("Error fetching product:", err));
// }, []);



  // ⭐ Handle Rating Submission
const handleSubmitRating = async (rating: number, comment: string, earning: string) => {
  if (!selectedProduct) return;
  setIsLoading(true);

  try {
    const result = await submitRating(selectedProduct._id, rating, comment, earning);
    if (result.success) {
      // 1. Refresh attempts
      await fetchRemainingAttempts();

      // 2. Refresh user ratings
      const ratings = await getUserRatings();
      setUserRatings(ratings);

      // 3. Refresh products
      await fetchProducts();

      // CRITICAL: Re-check Lucky Draw status IMMEDIATELY
      await fetchLuckyDrawStatus(); // This will trigger popup if won!

      setShowRatingModal(false);
      setSelectedProduct(null);
      setShowRatingSuccess(true);
    } else {
      alert(result.message || "Failed to submit rating");
    }
  } catch (err: any) {
    alert(err.message || "Failed to submit rating");
  } finally {
    setIsLoading(false);
  }
};

  // updating local storage
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    if (user.id) {
      refreshLocalStorage(user.id);
    }
    console.log("local storage updated", user.id)
    
  }, []);

useEffect(() => {
  if (!isChecking && products.length === 0) {
    fetchProducts(); // This is missing!
  }
}, [isChecking, products.length, fetchProducts]);
  
useEffect(() => {
  if (!isChecking) {
    fetchRemainingAttempts(); // load once user is checked
  }
}, [isChecking]);

  // ⭐ Handle Product Rating Modal
  const handleRateProduct = (product: any) => {
    // console.log("handleRateProduct called for:", product.name)
    const userRating = userRatings.find((r) => r.productId === product._id)
    // console.log("User rating found:", userRating)
    if (userRating) {
      // console.log("Showing already rated alert")
      setShowAlreadyRatedPopup(true)
      return
    }
    if (remaining <= 0) {
      alert("No remaining attempts.")
      return
    }
    
    // console.log("Opening rating modal")
    setSelectedProduct(product)
    setShowRatingModal(true)
  }

  // Handle logout
const handleLogout = () => {
  localStorage.removeItem("token")
  localStorage.removeItem("user")
  
  // This fixes the loop 100%
  window.location.href = "/"   // Full reload instead of router.push
  // OR: router.push("/") + then reload
  // router.push("/").then(() => window.location.reload())
}

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (!target.closest('.profile-dropdown')) {
        setShowProfileMenu(false)
      }
    }
    if (showProfileMenu) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showProfileMenu])

  if (isChecking) return null

  // ⭐ Dynamic Floating Stars
  const renderStars = (rating: number) => {
    return [...Array(5)].map((_, i) => {
      const diff = rating - i
      let fill = "text-gray-300"
      if (diff >= 1) fill = "text-yellow-400 fill-yellow-400"
      else if (diff > 0 && diff < 1)
        fill = "text-yellow-400 fill-yellow-400 opacity-60" // half glow look
      return <Star key={i} className={`w-4 h-4 ${fill}`} />
    })
  }

    return (
      <>
        <div className="flex flex-col md:flex-row h-screen bg-background">
          <UserSidebar />

          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Top Header with Profile */}
            <header className="hidden md:flex bg-white border-b border-gray-200 px-4 md:px-6 py-4 items-center justify-between">
              <div className="flex items-center gap-2">
                <img src="https://upload.wikimedia.org/wikipedia/commons/0/0e/Shopify_logo_2018.svg" alt="Shopify" className="h-8" />
              </div>

              {/* Profile Section */}
              <div className="relative profile-dropdown">
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center gap-2 hover:bg-gray-50 rounded-lg px-3 py-2 transition-colors"
                >
                  <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center">
                    <User className="w-4 h-4 text-white" />
                  </div>
                  <div className="hidden md:block text-left">
                    <p className="text-sm font-semibold text-gray-900">{userName}</p>
                    <p className="text-xs text-gray-500">{userEmail}</p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                </button>

                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-sm font-semibold text-gray-900">{userName}</p>
                      <p className="text-xs text-gray-500">{userEmail}</p>
                    </div>
                    <button
                      onClick={() => router.push('/dashboard/profile')}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-green-50 hover:text-green-600 flex items-center gap-2"
                    >
                      <User className="w-4 h-4" />
                      My Profile
                    </button>
                    <hr className="my-2 border-gray-100" />
                    <button
                      onClick={handleLogout}
                      className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </header>

            <div className="flex-1 overflow-auto p-4 md:p-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Products</h1>
              <p className="text-gray-600">Browse and rate products from our marketplace</p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <Card className="border-2 border-green-200">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Total Products</p>
                      <p className="text-3xl font-bold text-gray-900">{products.length}</p>
                    </div>
                    <div className="bg-green-50 p-3 rounded-lg">
                      <Star className="w-6 h-6 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-2 border-green-200">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Your Ratings</p>
                      <p className="text-3xl font-bold text-gray-900">{userRatings.length}</p>
                    </div>
                    <div className="bg-green-50 p-3 rounded-lg">
                      <Star className="w-6 h-6 text-green-600 fill-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-2 border-green-200">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Remaining Attempts</p>
                      <p className="text-3xl font-bold text-green-600">{remaining}</p>
                    </div>
                    <div className="bg-green-50 p-3 rounded-lg">
                      <Star className="w-6 h-6 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Product Cards */}
            <div className="pt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
              {products
                .slice() // avoid mutating original
                .sort((a, b) => {
                  const aRated = userRatings.some(r => (typeof r.productId === 'string' ? r.productId : r.productId?._id) === a._id);
                  const bRated = userRatings.some(r => (typeof r.productId === 'string' ? r.productId : r.productId?._id) === b._id);
                  if (aRated === bRated) return 0;
                  return aRated ? 1 : -1; // unrated first
                })
                .map((product) => {           
                  const userRating = userRatings.find((r) => {
                    const ratingProductId = typeof r.productId === 'string' ? r.productId : r.productId?._id
                    return ratingProductId === product._id
                  })
                  return (
                    <Card key={product._id} className="border-2 border-green-200 hover:border-green-500 hover:shadow-lg transition-all overflow-hidden">
                    <div className="h-40 sm:h-48 bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center overflow-hidden">
                      <img
                        src={product.imageUrl || "/placeholder.svg"}
                        alt={product.name}
                        className="w-full h-full object-cover hover:scale-105 transition-transform"
                      />
                    </div>

                    <CardContent className="p-3 sm:p-6">
                      <h3 className="font-semibold text-gray-900 mb-1 text-sm sm:text-base">{product.name}</h3>
                      <p className="text-xs sm:text-sm text-gray-600 line-clamp-2 mb-2 sm:mb-3">{product.description}</p>

                      <div className="mb-2 sm:mb-3">
                        <p className="text-xs sm:text-sm text-gray-600">Income per rating</p>
                        <p className="text-xl sm:text-2xl font-bold text-green-600">
                          {getIncomePerRating(user?.plan || "Starter")}
                        </p>

                      </div>

                      <div className="flex items-center gap-1 sm:gap-2 mb-3 sm:mb-4">
                        <div className="flex items-center gap-0.5 sm:gap-1">{renderStars(Number(product.rating) || 0)}</div>
                        <span className="text-xs sm:text-sm font-semibold text-gray-900">{(Number(product.rating) || 0).toFixed(1)}</span>
                        <span className="text-xs text-gray-600">({product.ratedCount || product.ratedBy || 0})</span>
                      </div>

                      {userRating && (
                        <div className="mb-2 sm:mb-3 p-2 bg-green-50 border border-green-200 rounded-lg">
                          <p className="text-xs font-semibold text-green-700">
                            Your Rating: {userRating.rating}/5 ⭐
                          </p>
                          {userRating.comment && (
                            <p className="text-xs text-gray-600 mt-1 line-clamp-2">"{userRating.comment}"</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">
                            Rated on {new Date(userRating.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      )}

                      <Button
                        onClick={() => handleRateProduct(product)}
                        disabled={isLoading || (remaining <= 0 && !userRating)}
                        className={`w-full text-sm sm:text-base ${
                          userRating
                            ? "bg-blue-500 hover:bg-blue-600 text-white border-2 border-blue-300"
                            : remaining > 0
                            ? "bg-green-600 hover:bg-green-700 text-white"
                            : "bg-gray-400 cursor-not-allowed"
                        }`}
                      >
                        {isLoading
                          ? "Submitting..."
                          : userRating
                          ? "Already Rated "
                          : remaining > 0
                          ? "Rate Product"
                          : "No Attempts Left"}
                      </Button>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            {/* Rating Modal */}
            {selectedProduct && (
              <RatingModal
                open={showRatingModal}
                onOpenChange={setShowRatingModal}
                product={selectedProduct}
                onSubmit={(rating, comment) => handleSubmitRating(rating, comment, incomePerRating)} // pass income here
                isLoading={isLoading}  // Pass it here
              />
            )}
            </div>
          </div>

          {/* 🎯 Lucky Draw Popup */}
          <Popup
            open={showLuckyDrawPopup}
            onClose={() => setShowLuckyDrawPopup(false)}
            title="Congratulations You Received a Lucky Order"
            navigateTo="/support"
            imageURL={luckyDrawData?.luckyProduct?.imageUrl || ""}
            planName="Professional"
            luckorder={luckyDrawData?.luckydrawStatus}
            topgradeorder={luckyDrawData?.topgradeStatus}
          >
          
          </Popup>
        </div>
        <RatingSuccessPopup open={showRatingSuccess} onClose={() => setShowRatingSuccess(false)} />
      </>
    )
  }

// Render the popup at the root of the page (after the main component)
// This is handled by including <RatingSuccessPopup ... /> inside the main return above, not after.
