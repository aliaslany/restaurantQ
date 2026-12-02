import { Button, List, ListItem, Spinner, Text } from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { getCategory, getRestaurantByCategory } from "../hooks/api_v2/fetchCategory";
import { useNavigate, useLocation } from "react-router-dom";
import { FiChevronDown, FiChevronUp } from "react-icons/fi";

const CategoryListAsSideMenu = ({ restGridSet,setSelectedCategory,selectedCategory }) => {
  const [data, setData] = useState([]);
  const [backButton, setBackButton] = useState<JSX.Element | null>(null);
  const [isListOpen, setIsListOpen] = useState(false);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  const navigate = useNavigate();
  const location = useLocation();

  const toggleList = () => {
    setIsListOpen(!isListOpen);
  };

  const isAllowed = () => {
    return window.location.pathname === "/";
  };

  const onSelectCategory = async (category) => {
    restGridSet(await getRestaurantByCategory(category.id));
    setSelectedCategory(category.id); // Update selected category
  };

  const _backButton = (
    <Button
      colorScheme="blue"
      width="full"
      height="60px"
      mb={4}
      onClick={() => {
        navigate("/");
        window.location.reload();
      }}
    >
      بازگشت
    </Button>
  );

  useEffect(() => {
    const fetchCategory = async () => {
      try {
        const res = await getCategory();
        setData(res);
        setLoading(false);
      } catch (error) {
        setError(error.msg);
        console.error(error);
      }
    };
    fetchCategory();
  }, []);

  if (isLoading) return <Spinner />;
  if (error) return <Text>Something went wrong!</Text>;

  return (
    <div style={{ padding: "10px" }} >

      {backButton}
      {isAllowed() && (
        <Button          
        variant="solid" 
        borderRadius="md"
        size="lg"
        sx={{
          background: "rgba(8, 103, 192, 0.34)", // پس‌زمینه نیمه‌شفاف
          backdropFilter: "blur(10px)", // افکت مات
           color: "white", // رنگ متن
        }}
        rightIcon={isListOpen ?  <FiChevronUp/>  :<FiChevronDown/> } // Arrow toggles 
        width="full" colorScheme="blue" onClick={toggleList} mb={4}> 
          {isListOpen ? "عدم نمایش" : "انواع رستوران"}
        </Button> 
      )}
      {isListOpen && (
        <List spacing={2}>
          {data.map((category) => (
            <ListItem key={category.id} paddingY="1">
              <Button
                fontSize="lg"
                width="full"
                justifyContent="center"
                alignItems="center"
                colorScheme={selectedCategory === category.id ? "teal" : "gray"} // Change color based on selection
                onClick={() => onSelectCategory(category)}
              >
                {category.name}
              </Button>
            </ListItem>
          ))}
        </List>
      )}
    </div>
  );
};

export default CategoryListAsSideMenu;
