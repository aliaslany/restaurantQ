import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Grid, GridItem, Show, Button, Center, Box } from "@chakra-ui/react"; 
import NavBar from "./components/NavBar";  
import RestaurantGrid from "./components/RestaurantGrid"; 
import RestaurantDetail from "./components/RestaurantDetail";
import AddAnswer from "./components/AddAnswer";
import UserProfile  from "./components/userProfile";
import { Icons, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import CategoryListAsSideMenu from "./components/CategoryListAsSideMenu";
import { Category } from "./hooks/useCategory";
import { getToken } from "./hooks/api_v2/fetchCategory";
import Modal from './components/ModalComponent';
import Footer from "./components/Footer";  
import bgImage from './assets/bg.jpg'; // Import the background image
import CV from "./components/CV";
import FAQ from "./components/FAQ";
import Conditions from "./components/conditions";


function App() {

  const [restaurantRes, setRestaurantRes] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [isOpen, setIsOpen] = useState(false);
  // Example user data to pass as props
  const favorites = ["رستوران شهرزاد", "رستوران پارسی"];
  
  // Usage
  
  // Usage in another component

  useEffect(() => {
    console.log('=========selectedCategory>>', selectedCategory);
  }, [setRestaurantRes, selectedCategory]);

  return ( 
    
    <Box display="flex" flexDirection="column" height={"100%"}
  position="relative"
  _before={{
    content: `""`,
    position: "fixed", 
    width: "100%",
    height: "100%",
    backgroundImage: `linear-gradient(rgb(4, 12, 29),rgba(5, 8, 31, 0.82), rgba(3, 0, 17, 0.31)), url(${bgImage})`, 
    backgroundAttachment:"fixed",
    backgroundSize: "cover",
     backgroundRepeat: "no-repeat", // Test if repeat works in isolation
    backgroundPosition: "center",
    zIndex: -1, // Ensures the background stays behind the content
  }} > 
            {/* <h1>Welcome to the App</h1> */}
            <Button
      position="fixed"
      padding="30px"
      bottom="20px"
      left="20px"
      zIndex="1000" // Ensures it's above other elements
      colorScheme="teal"
      size="lg" 
      borderRadius="50%"
      boxShadow="0px 4px 6px rgba(0, 0, 0, 0.23)"
      
  onClick={() => {
    window.open("http://localhost:3000/find/"+"support ID", "_blank");/////////////////to complete
      }}
      _hover={{
        transform: "scale(1.1)",
        transition: "all 0.3s ease-in-out", 
      }}
      bgImage="url('/src/assets/support-chat.jpg')" // Background image
      bgSize="cover"
      bgPosition="center"
      bgRepeat="no-repeat"
      aria-label="گفتگو با پشتیبانی"
    > 
    </Button>
    <BrowserRouter  >
      {!getToken() ? (
        // Centered button with a bigger and lighter style
        <Center h="100vh">
          <Button
            variant="solid"
            colorScheme="teal"
            background="#56c8d8"  // Lighter background color
            borderRadius="20px"    // Larger rounded corners
            padding="20px 40px"    // Bigger padding for larger button
            fontSize="24px"        // Bigger font size
            fontWeight="bold"
            boxShadow="0 6px 12px rgba(0, 0, 0, 0.2)"
            width="250px"
            height="80px"
            _hover={{
              background: "#42a1b2",  // Slightly darker on hover
              transform: "scale(1.1)",
              transition: "all 0.3s ease-in-out",
            }}
            _focus={{
              outline: "none",
              boxShadow: "0 0 0 2px rgba(0, 0, 0, 0.4)",
            }}
            onClick={() => setIsOpen(true)}
          >
            ورود
          </Button>
        </Center>
      ) : (
        <Grid 
          className="grid-container"
          templateRows={{
            base: "auto 1fr", // Stretch main content to fill remaining space
            lg: "auto 1fr",  // Same for large screens
          }}
          flex={1}// Ensures the main content stretches to fill the available space
          templateAreas={{
            base: `"nav" "main"`,
            lg: `"nav nav" "aside main"`,
          }}
          templateColumns={{
            base: "1fr",
            lg: "200px 1fr",
          }}
        >

          <GridItem area="nav" zIndex={1000}>
            <NavBar restGridSet={setRestaurantRes} selectedCategory={selectedCategory} />
          </GridItem>
          <Show above="lg" >
            <GridItem  borderLeftWidth="1px" borderLeftColor="black" borderTopWidth="1px" borderTopColor="black" height="95%" borderTopLeftRadius="10px"  area="aside" paddingX={3} paddingY={6}>
              <CategoryListAsSideMenu  restGridSet={setRestaurantRes}
                setSelectedCategory={setSelectedCategory} selectedCategory={selectedCategory}
              />
            </GridItem>
          </Show>
          <GridItem area="main"  >
            <Routes>
              <Route
                path="/"
                element={<RestaurantGrid selectedCategory={selectedCategory} resData={restaurantRes} />}
              />

              <Route path="/profile" element={  <UserProfile favorites={favorites} />} />
              <Route path="/cv" element={<CV />} />
              <Route path="/conditions" element={<Conditions />} />
              <Route path="/faq" element={<FAQ />} />
              {/* <Route path="/addrestaurant" element={<AddRestaurant />} /> */}
              {/* <Route path="/categories" element={<CategpryList />} /> */}
              <Route path="/restaurant-detail/:id" element={<RestaurantDetail />} />
              <Route path="/addَAnswers/restsaurant-id/:id/Expectation" element={<AddAnswer isExpectation={true} />} />
              <Route path="/addَAnswers/restsaurant-id/:id/Perception" element={<AddAnswer isExpectation={false} />} />
              {/* Add more routes as needed */}
            </Routes>
            
          </GridItem>
        </Grid>
        
      )}
      {isOpen && <Modal setIsOpen={setIsOpen} />}

      <ToastContainer />
      <Footer  /> 
    </BrowserRouter>
    </Box>
  );
}

export default App;
