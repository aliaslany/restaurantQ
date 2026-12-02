import { HStack, Image } from "@chakra-ui/react";
import logo from "../assets/logo.png";
import ColorModeSwitch from "./ColorModeSwitch";
import SearchInput from "./SearchInput";
import { useNavigate } from 'react-router-dom'; // For reading URL parameters



const NavBar =({restGridSet, selectedCategory}) => { 
  const navigate = useNavigate();

  function profile() {
    navigate(`/profile`)
  }
  return (
    <HStack borderBottomWidth={"0.1px"} borderBottomColor={"#0D1B2A"}  margin={"1px"} padding="10px">
      <Image src={logo} boxSize="70px" cursor={"pointer"} onClick={profile} />
      <SearchInput  restGridSet={restGridSet} selectedCategory={selectedCategory} />
      <ColorModeSwitch />
    </HStack>
  );
};

export default NavBar;
