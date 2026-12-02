import { Box,SimpleGrid, Text,Button } from "@chakra-ui/react"; 
import { BiSad ,BiSearch } from "react-icons/bi";
import RestaurantCard from "./RestaurantCard";
import RestaurantCardContainer from "./RestaurantCardContainer";
import { Category } from "../hooks/useCategory";
import { useEffect, useState } from "react";
import { getRestaurant } from "../hooks/api_v2/fetchCategory";
import 'reactjs-popup/dist/index.css';

interface Props {
  selectedCategory: Category | null;
  resData: any | null;
}

const RestaurantGrid = ({ selectedCategory, resData }: Props) => {
  const [data, setData] = useState([]);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState(""); 
    const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    // setShowContent(!showContent);
    
    const fetchRestaurant = async () => {
      try {
        var res;
        if (resData !== null) {
          res = await resData;
        } else {
          res = await getRestaurant();
        }
        setData(res);
        setLoading(false);
      } catch (error) {
        setError(error.msg);
        console.error(error);
      } 
      !(resData.length>0) ?setShowContent(true):setShowContent(false)
      }
       
    fetchRestaurant();
  }, [resData]);

  return (
    <>
      {error && <Text>{error}</Text>}
      
      { data.length>0 &&(
        <SimpleGrid  borderTopWidth="0.1px" borderTopColor="black" borderTopRightRadius="10px"
          columns={{ sm: 1, md: 2, lg: 3, xl: 4 }}
          spacing={4}
          padding="8px"
        >
          {data && data.map((restaurant) => (
            <RestaurantCardContainer  key={restaurant.objectId}>
              <RestaurantCard  restaurant={restaurant} />
            </RestaurantCardContainer>
          ))}
        </SimpleGrid>)||(   (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      height: "100%",
      justifyContent: "center",
      alignItems: "center",
      opacity:showContent?1: 0, 
      transition: "opacity 2s ease-in-out, transform 1s ease-in-out",
    }}
  >
    <Box
      display="flex"
      alignItems="center"
      margin="0 auto"
      width="fit-content"
      justifyContent="center"
      bg="rgba(255, 150, 64, 0.36)"
      borderRadius="10px"
      padding="10px"
      color="rgb(255, 255, 255)"
      fontSize="lg" 
    >
      <BiSad style={{ marginRight: "8px" }} /> {/* Add icon */}
      <Text>نتیجه ای یافت نشد.</Text>
    </Box>
    <Button
      margin="15px"
      colorScheme="blue"
      leftIcon={<BiSearch />}
      size="md"
      //onClick={handleButtonClick} // Define your action here
    >
      جستجوی بیشتر در محدوده 0.5
    </Button>
  </div>
) 
          )
        }

    </>
  );
};

export default RestaurantGrid;
