import { Restaurant } from "../hooks/useRestaurants";
import { Card, CardBody, Heading, Progress, Image, HStack, Link, Text, VStack } from "@chakra-ui/react";
import { FaFacebookF, FaInstagram, FaWhatsapp } from "react-icons/fa";
import { MdEmail, MdWeb, MdPhone } from "react-icons/md";
import Views from "./Views";
import { genRandomNumber } from "../hooks/utils";

interface Props {
  restaurant: Restaurant;
}

const RestaurantCard = ({ restaurant }: Props) => {
  // Construct URLs based on provided identifiers or usernames
  const facebookUrl = restaurant.facebook
    ? `https://facebook.com/${restaurant.facebook}`
    : "";
  const instagramUrl = restaurant.instagram
    ? `https://instagram.com/${restaurant.instagram}`
    : "";
  const whatsappUrl = restaurant.whatsapp
    ? `https://wa.me/${restaurant.whatsapp}`
    : "";
  const emailUrl = restaurant.email ? `mailto:${restaurant.email}` : "";
  const supportChat = restaurant.ownerUserId ? `http://localhost:3000/find/${restaurant.ownerUserId}` : "";
  const phoneUrl = restaurant.phone ? `tel:${restaurant.phone}` : "";
  const webUrl = restaurant.web ? restaurant.web : ""; // Assuming web is already a complete URL

  const restaurantDetil = () => {
    window.location.href = `/restaurant-detail/${restaurant.id}`;
  };

  return (
    <Card
      overflow="hidden"
      borderRadius="lg"
      boxShadow="lg"
      bg="gray.900" // Dark background color for the card
      transition="transform 0.3s ease-in-out, box-shadow 0.3s ease, background 0.3s ease"
      _hover={{
        transform: "scale(1.05)",
        boxShadow: "2xl",
        background: "linear-gradient(45deg, #2c3e50, #34495e)", // Subtle gradient on hover
      }}
    >
      <Image
        src={restaurant.url}
        alt={restaurant.name}
        borderTopRadius="lg"
        objectFit="cover"
        height="200px"
      />
      <CardBody>
        <Heading size="md" marginBottom={4}>
          <HStack justifyContent="space-between" direction="column" spacing={2}>
            <Text
              as="h1"
              onClick={() => restaurantDetil()}
              fontWeight="bold"
              fontSize="larger"
              color="teal.300" // Lighter text color for dark theme
              cursor="pointer"
              _hover={{
                color: "teal.500", // Hover effect for restaurant name
              }}
            >
              {`${restaurant.name}`/* نام رستوران */} 
            </Text>

            {/* Views */}
            <Views views={restaurant.objectId} />
          </HStack>
        </Heading>

        <VStack spacing={3} align="stretch">
          {/* Progress bar showing average */}
          {restaurant.avarage && (
            <VStack spacing={2} align="stretch" width="100%">
              <HStack spacing={2} justify="space-between" align="center">
                <Text fontSize="small" color="gray.300">
                  امیتاز کیفی
                </Text>
                <Progress
                  value={(restaurant.avarage / 5) * 100} // Progress as percentage of 5
                  colorScheme="teal"
                  size="md"
                  width="80%" // Adjusted width for the progress bar
                  //marginBottom={2}
                  borderRadius="md"
                  isIndeterminate={false}
                  _before={{
                    transition: "width 1s ease-out", // Adding smooth animation to the progress bar
                  }}
                />
              </HStack>
              <Text fontSize="sm" textAlign="center" color="gray.300">
                {`${restaurant.avarage} از 5`}
              </Text>
            </VStack>
          )}

          {/* Social Media & Contact Links */}
          <HStack spacing={8} wrap="wrap" justify="space-between">
            {restaurant.phone && (
              <Link
                href={phoneUrl}
                isExternal
                aria-label="Phone"
                _hover={{ color: "teal.400" }}
              >
                <MdPhone size={20} color="gray.300" />
              </Link>
            )}
            {restaurant.facebook && (
              <Link
                href={facebookUrl}
                isExternal
                aria-label="Facebook"
                _hover={{ color: "teal.400" }}
              >
                <FaFacebookF size={20} color="gray.300" />
              </Link>
            )}
            {restaurant.instagram && (
              <Link
                href={instagramUrl}
                isExternal
                aria-label="Instagram"
                _hover={{ color: "teal.400" }}
              >
                <FaInstagram size={20} color="gray.300" />
              </Link>
            )}
            {restaurant.whatsapp && (
              <Link
                href={whatsappUrl}
                isExternal
                aria-label="WhatsApp"
                _hover={{ color: "teal.400" }}
              >
                <FaWhatsapp size={20} color="gray.300" />
              </Link>
            )}
              {restaurant.ownerUserId && (
              <Link
                href={supportChat}
                isExternal
                aria-label="Chat"
                _hover={{ color: "teal.400" }}
              >
                <MdEmail size={20} color="gray.300" />
              </Link>
            )}
            {restaurant.email && (
              <Link
              onClick={() => {
                window.open(emailUrl); // Open in a new tab
              }} 
                isExternal
                aria-label="Email"
                _hover={{ color: "teal.400" }}
              >
                <MdEmail size={20} color="gray.300" />
              </Link>
            )}
            {restaurant.web && (
              <Link
                href={webUrl}
                isExternal
                aria-label="Website"
                _hover={{ color: "teal.400" }}
              >
                <MdWeb size={20} color="gray.300" />
              </Link>
            )}
          </HStack>
        </VStack>
      </CardBody>
    </Card>
  );
};

export default RestaurantCard;
