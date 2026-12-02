import { Input, InputGroup, InputLeftElement, Button, Box, Flex, InputRightElement, Center } from "@chakra-ui/react";
import { useRef, useEffect, useState } from "react";
import { BsSearch } from "react-icons/bs";
import { FiChevronDown, FiChevronUp } from "react-icons/fi";
import AccordionMenu from "./Accordion";
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { getQuetionType, getRestaurant, restaurantSearch, getSearchResult } from "../hooks/api_v2/fetchCategory";
import { motion } from "framer-motion";//added for search bar to roll out slighty 
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { FiChevronLeft, FiChevronRight, FiLogOut, FiHome } from "react-icons/fi";



const MotionDiv = motion.div;
const theme = createTheme();
const SearchInput = ({ restGridSet, selectedCategory }) => {

  const [data, setData] = useState([]);
  const [distances, setDistances] = useState({});
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const [AccSearchVisible, setAccSearchVisible] = useState(false);
  let [avarageType, setAvarageType] = useState([]);
  const navigate = useNavigate();

  const darkTheme = createTheme({
    palette: {
      mode: 'dark',
      primary: {
        main: '#1976d2', // Customize primary color
      },
      secondary: {
        main: '#f50057', // Customize secondary color
      },
    },
  });
  const Logout = () => {
    localStorage.removeItem('jwt-token')
    window.location.reload()
  }
  const openSearchBar = () => {
    // Add your click handling logic here
    setIsSearchVisible(!isSearchVisible);
    // restGridSet(null)// reset grid to its original
  };
  const searchRestaurantsByWords = async () => {
    try {
      const searchText = document.getElementById("searchInput").value;

      const response = await restaurantSearch(`?searchInput=${encodeURIComponent(searchText)}`);
      restGridSet(response);
      console.log(response.data)
    } catch (error) {
      console.error('Error sending progress:', error);
    }
  };



  const searchQuality_onClick = async () => {

    try {
      let distanceQuery = ''
      if (distances?.distances?.length) {
        distanceQuery = `&distances=${JSON.stringify(distances)}`
      }
      let avarageTypeQuery = ''
      if (avarageType.length > 0) {
        avarageTypeQuery = `avarage_type=${JSON.stringify(avarageType)}`
      }else{
        distanceQuery = ''
      }

      let selectedCategoryQuery = ''

      if (selectedCategory) {
        selectedCategoryQuery = `&category_id=${selectedCategory}`
      }
      const response = await getSearchResult(avarageTypeQuery + distanceQuery + selectedCategoryQuery)
      let allRestaurants = await getRestaurant();
      if(response.length || !response.length && (selectedCategory || avarageTypeQuery || distanceQuery)){
        let avgResponse = Array.from(response);
        allRestaurants = allRestaurants.filter(item => avgResponse.find(avg => avg.restaurant_id === item.id))
      }

      restGridSet(allRestaurants);
    } catch (error) {
      console.error('Error sending progress:', error);
    }
  };
  const isAllowed = () => {
    return window.location.pathname === '/'
  }
  const goToMainPage = ()=>{
    navigate("/");
    window.location.reload();
  }
  const openAccSearchBar = () => {
    setAccSearchVisible(!AccSearchVisible);
  };

  useEffect(() => {
    const fetchQuestionTypes = async () => {
      try {
        let res = await getQuetionType();
        for (let i = 0; i < res.length; i++) {
          const element = res[i];
          if ((element).visibility === false) {
            res.splice(i, 1);
          }
        }
        setData(res);
      } catch (error) {
        console.error(error);
      }
    };
    fetchQuestionTypes();

  }, []);

  return (

    <form>
      <ThemeProvider theme={theme}>
        <InputGroup
          style={{
            display: 'inline-flex', 
            flexWrap: 'wrap'
          }}>
        
          <Button
            rightIcon={<FiLogOut />} // آیکون خروج
            variant="contained"
            color="primary" // Use the primary color defined in the theme
            background="#0e4063" 
            style={{ 
              marginBottom: '16px',
              marginTop: '16px',
              marginLeft: '16px',
              borderRadius: '8px',  // Rounded corners
              padding: '10px 20px', // Adjust padding for a better look
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)', // Add a shadow for depth
            }}
            onClick={Logout}>
            خروج
          </Button>
          {!isAllowed() && <Button
            variant="contained"
            color="primary" // Use the primary color defined in the theme
            background="#0e4063"
            style={{
              marginBottom: '16px',
              width: 'auto', // Increased width to accommodate content better
              marginTop: '16px',
              marginLeft: '16px',
              borderRadius: '8px', // Rounded corners
              padding: '10px 20px', // Adjust padding for a better look
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)', // Add a shadow for depth 
              justifyContent: 'center', // Center horizontally
              alignItems: 'center', // Center vertically
            }}
            onClick={goToMainPage}
          >
            <p style={{ margin: 0, color: 'white' }}>صفحه اصلی  </p> {/* Set color to white */}
                  <FiHome />

          </Button>}


          {isAllowed() && <Button
            variant="contained"
            color="primary" // Use the primary color defined in the theme
            rightIcon={isSearchVisible ? <FiChevronRight onClick={openSearchBar}/>:<FiChevronLeft onClick={openSearchBar} />   } // Arrow toggles  
            background="#0e4063"
            display="flex"
            style={{
              marginBottom: '16px',
              marginTop: '16px',
              borderRadius: '8px',  // Rounded corners
              padding: '10px 20px', // Adjust padding for a better look
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)', // Add a shadow for depth
            }}
          >
            <Flex  alignItems="self-start" style={{ gap: "10px" }}>
              <div onClick={openSearchBar}>
                جست و جو با کلمه
              </div>
              {isSearchVisible && ( // Conditionally render the search bar 
                <MotionDiv
                  style={{
                    paddingLeft: "8px",
                    paddingRight: "8px",
                    borderRight: "1px solid #ccc"
                  }}
                  initial={{ opacity: 0, width: "30%" }}
                  animate={{ opacity: 1, width: '100%' }}
                  transition={{ duration: 0.3 }}
                >
                  <InputGroup>
                    <Input
                      borderRadius={20}
                      placeholder="رستوران یا مشخصات "
                      variant="filled"
                      id="searchInput" />
                    <InputLeftElement children={<BsSearch
                      onClick={searchRestaurantsByWords}
                      alignmentBaseline="middle" />} />
                  </InputGroup>
                </MotionDiv>

              )}

            </Flex>
          </Button >}

              <InputLeftElement >
          <Flex   
          
            display= "inline-flex"
          flexDirection={"row-reverse"} > 
              {isAllowed() && 
                <Button
                
                variant="contained"
                color="primary" // Use the primary color defined in the theme
                leftIcon={AccSearchVisible ? <FiChevronLeft  />  :<FiChevronRight/> } // Arrow toggles  
                background="#0e4063"
                style={{
                  marginBottom: '16px',
                  marginTop: '16px',
                  borderRadius: '8px',  // Rounded corners
                  padding: '10px 20px', // Adjust padding for a better look
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)', // Add a shadow for depth
                }}
                onClick={openAccSearchBar}>   جست و جوی دقیق   </Button>}
              {AccSearchVisible && isAllowed() && ( // Conditionally render the search bar 
                <MotionDiv
                
                  style={{
                    
                    flexDirection : "row",
                    cursor: "pointer",
                    paddingLeft: "8px",
                    paddingRight: "8px",
                    //borderLeft: "1px solid #ccc"

                  }}
                  initial={{ opacity: 0, width:"70%" }}
                  animate={{ opacity: 1, width: '100%' }} 
                  transition={{ duration: 0.3 ,   ease: "easeInOut"}}
                  
                >
                  <InputGroup 
                   maxHeight={"10px"} 
                   style={{   
                    marginBottom: '6px',
                    marginTop: '6px',   // Rounded corners
                    padding: '1%', // Adjust padding for a better look  
                  }}>
                   
                    
                   <div style={{ display: "flex",position: "relative" , justifyContent: "center", alignItems: "center", marginLeft:"24px" ,  marginTop: '20px'}}>
                      <BsSearch size="18px" style={{position:"absolute"}} onClick={searchQuality_onClick} /> 
                      </div>
                    {data.map((searchItem) => (
                      <AccordionMenu  
                        content={searchItem}
                        setAvarageType={setAvarageType}
                        avarageType={avarageType} 
                        setDistances={setDistances}
                      />
                    ))
                    } 
                  </InputGroup>
                </MotionDiv>

              )} 
            </Flex>  
            </InputLeftElement>
        </InputGroup>
      </ThemeProvider>
    </form>
  );
};

export default SearchInput;
